import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

function hasUsableBearer(req: { headers: { get(name: string): string | null } }): boolean {
  const v = req.headers.get('Authorization')?.trim();
  return !!v && /^Bearer\s+\S+/.test(v);
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getAccessToken();

  if (!token) {
    return next(req);
  }

  // No sobrescribir si ya hay un Bearer explícito (p. ej. llamada manual a /auth/me).
  if (hasUsableBearer(req)) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
