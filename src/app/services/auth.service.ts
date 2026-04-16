import { Injectable, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, of, switchMap, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthUser } from '../models/alert.model';

const STORAGE_KEY = 'flood_alert_auth';

interface StoredSession {
  access_token: string;
  refresh_token: string;
  /** Copia para mostrar nombre/email al recargar antes de que responda /auth/me */
  user?: AuthUser;
}

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: { id: string; email?: string; full_name?: string };
}

interface RegisterResponse {
  message: string;
  user?: { id: string; email?: string };
  access_token?: string;
  refresh_token?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  readonly user = signal<AuthUser | null>(null);

  constructor() {
    this.restoreSession();
  }

  private readStorage(): StoredSession | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredSession;
    } catch {
      return null;
    }
  }

  getAccessToken(): string | null {
    return this.readStorage()?.access_token ?? null;
  }

  getRefreshToken(): string | null {
    return this.readStorage()?.refresh_token ?? null;
  }

  isLoggedIn(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * Restaura sesión desde localStorage: datos en caché al instante y validación con el servidor.
   * Si el access token expiró, intenta renovarlo con el refresh token (sesión persistente).
   */
  restoreSession(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    if (!this.getAccessToken()) {
      this.user.set(null);
      return;
    }

    const cached = this.readStorage()?.user;
    if (cached) {
      this.user.set(cached);
    }

    this.http
      .get<{ user: AuthUser }>(`${environment.apiUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${this.getAccessToken()!}` },
      })
      .pipe(
        tap(({ user }) => {
          this.user.set(user);
          this.persistTokens(this.getAccessToken()!, this.getRefreshToken()!, user);
        }),
        catchError((err: unknown) => {
          const status = err instanceof HttpErrorResponse ? err.status : 0;
          if (status === 401) {
            return this.refreshSession();
          }
          return of(null);
        }),
      )
      .subscribe();
  }

  /** Renueva tokens y vuelve a cargar el usuario (p. ej. access JWT expirado). */
  private refreshSession(): Observable<null> {
    const rt = this.getRefreshToken();
    if (!rt) {
      this.clearAuth();
      return of(null);
    }

    return this.http
      .post<{ access_token: string; refresh_token: string }>(`${environment.apiUrl}/auth/refresh`, {
        refresh_token: rt,
      })
      .pipe(
        switchMap((tokens) => {
          this.persistTokens(tokens.access_token, tokens.refresh_token);
          return this.http.get<{ user: AuthUser }>(`${environment.apiUrl}/auth/me`, {
            headers: { Authorization: `Bearer ${tokens.access_token}` },
          });
        }),
        tap((res) => {
          this.user.set(res.user);
          this.persistTokens(this.getAccessToken()!, this.getRefreshToken()!, res.user);
        }),
        map(() => null),
        catchError(() => {
          this.clearAuth();
          return of(null);
        }),
      );
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password }).pipe(
      tap((res) => {
        const u: AuthUser = {
          id: res.user.id,
          email: res.user.email,
          user_metadata: { full_name: res.user.full_name },
        };
        this.persistTokens(res.access_token, res.refresh_token, u);
        this.user.set(u);
      }),
    );
  }

  register(email: string, password: string, full_name: string): Observable<RegisterResponse> {
    return this.http
      .post<RegisterResponse>(`${environment.apiUrl}/auth/register`, { email, password, full_name })
      .pipe(
        tap((res) => {
          if (res.access_token && res.refresh_token && res.user?.id) {
            const u: AuthUser = {
              id: res.user.id,
              email: res.user.email,
              user_metadata: { full_name: full_name },
            };
            this.persistTokens(res.access_token, res.refresh_token, u);
            this.user.set(u);
          }
        }),
      );
  }

  logout(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/auth/logout`, {}).pipe(
      tap(() => {
        this.clearAuth();
        this.router.navigate(['/']);
      }),
      catchError(() => {
        this.clearAuth();
        this.router.navigate(['/']);
        return of({ message: 'ok' });
      }),
    );
  }

  setSession(access_token: string, refresh_token: string, user: AuthUser): void {
    this.persistTokens(access_token, refresh_token, user);
    this.user.set(user);
  }

  clearAuth(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(STORAGE_KEY);
    }
    this.user.set(null);
  }

  private persistTokens(access_token: string, refresh_token: string, user?: AuthUser): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const prev = this.readStorage();
    const payload: StoredSession = { access_token, refresh_token };
    if (user !== undefined) {
      payload.user = user;
    } else if (prev?.user) {
      payload.user = prev.user;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }
}
