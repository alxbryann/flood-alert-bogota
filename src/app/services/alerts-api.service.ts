import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Alert } from '../models/alert.model';
import { AuthService } from './auth.service';

export interface CreateAlertBody {
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  location: string;
  latitude?: number;
  longitude?: number;
}

@Injectable({ providedIn: 'root' })
export class AlertsApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private authHeaders(): HttpHeaders | undefined {
    const t = this.auth.getAccessToken();
    return t ? new HttpHeaders({ Authorization: `Bearer ${t}` }) : undefined;
  }

  /** Todas las alertas activas (público, sin sesión). */
  listActive(limit = 200): Observable<{ data: Alert[]; total: number }> {
    const params = new HttpParams()
      .set('active', 'true')
      .set('limit', String(limit))
      .set('offset', '0');
    return this.http.get<{ data: Alert[]; total: number }>(`${environment.apiUrl}/alerts`, { params });
  }

  listMine(): Observable<{ data: Alert[] }> {
    const h = this.authHeaders();
    return this.http.get<{ data: Alert[] }>(`${environment.apiUrl}/alerts/mine`, h ? { headers: h } : {});
  }

  create(body: CreateAlertBody): Observable<{ data: Alert }> {
    const h = this.authHeaders();
    return this.http.post<{ data: Alert }>(`${environment.apiUrl}/alerts`, body, h ? { headers: h } : {});
  }

  /** Desactiva la alerta (solo el autor autenticado). */
  delete(id: string): Observable<{ message: string }> {
    const h = this.authHeaders();
    return this.http.delete<{ message: string }>(`${environment.apiUrl}/alerts/${id}`, h ? { headers: h } : {});
  }
}
