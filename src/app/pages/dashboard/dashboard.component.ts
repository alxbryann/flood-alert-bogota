import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { AlertsApiService } from '../../services/alerts-api.service';
import { Alert } from '../../models/alert.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly alertsApi = inject(AlertsApiService);

  alerts: Alert[] = [];
  loadingList = true;
  submitting = false;
  formError = '';
  listError = '';
  deletingId: string | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
    severity: this.fb.nonNullable.control<'low' | 'medium' | 'high' | 'critical'>('medium', {
      validators: [Validators.required],
    }),
    location: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    latitude: this.fb.control<number | null>(null),
    longitude: this.fb.control<number | null>(null),
  });

  ngOnInit(): void {
    this.loadAlerts();
  }

  loadAlerts(): void {
    this.loadingList = true;
    this.listError = '';
    this.alertsApi.listMine().subscribe({
      next: (res) => {
        this.alerts = res.data;
        this.loadingList = false;
      },
      error: () => {
        this.loadingList = false;
        this.listError = 'No se pudieron cargar las alertas.';
      },
    });
  }

  submit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      this.formError = 'Completa todos los campos correctamente antes de publicar.';
      return;
    }
    this.submitting = true;
    const v = this.form.getRawValue();
    const body = {
      title: v.title,
      description: v.description,
      severity: v.severity,
      location: v.location,
      ...(v.latitude != null && !Number.isNaN(v.latitude) ? { latitude: v.latitude } : {}),
      ...(v.longitude != null && !Number.isNaN(v.longitude) ? { longitude: v.longitude } : {}),
    };

    this.alertsApi.create(body).subscribe({
      next: (res) => {
        this.alerts = [res.data, ...this.alerts];
        this.form.reset({
          title: '',
          description: '',
          severity: 'medium',
          location: '',
          latitude: null,
          longitude: null,
        });
        this.submitting = false;
      },
      error: (err) => {
        this.submitting = false;
        this.formError = err.error?.error || 'No se pudo crear la alerta.';
      },
    });
  }

  displayName(): string {
    const u = this.auth.user();
    return u?.user_metadata?.full_name || u?.email || 'Usuario';
  }

  severityLabel(s: Alert['severity']): string {
    const map: Record<Alert['severity'], string> = {
      low: 'Baja',
      medium: 'Media',
      high: 'Alta',
      critical: 'Crítica',
    };
    return map[s];
  }

  deleteAlert(alert: Alert): void {
    if (!alert.active || this.deletingId) return;
    const ok = confirm(
      `¿Desactivar la alerta «${alert.title}»? Dejará de mostrarse en el estado público.`,
    );
    if (!ok) return;

    this.deletingId = alert.id;
    this.listError = '';
    this.alertsApi.delete(alert.id).subscribe({
      next: () => {
        this.deletingId = null;
        this.alerts = this.alerts.map((a) =>
          a.id === alert.id ? { ...a, active: false, updated_at: new Date().toISOString() } : a,
        );
      },
      error: (err) => {
        this.deletingId = null;
        this.listError = err.error?.error || 'No se pudo eliminar la alerta.';
      },
    });
  }

  logout(): void {
    this.auth.logout().subscribe();
  }
}
