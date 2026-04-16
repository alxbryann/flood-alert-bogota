import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  template: `
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;">
      <p>Verificando sesión...</p>
    </div>
  `,
})
export class AuthCallbackComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  ngOnInit(): void {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');

    if (!access_token || !refresh_token) {
      this.router.navigate(['/login']);
      return;
    }

    try {
      const payload = JSON.parse(atob(access_token.split('.')[1]));
      this.auth.setSession(access_token, refresh_token, {
        id: payload.sub,
        email: payload.email,
        user_metadata: payload.user_metadata ?? {},
      });
      this.router.navigate(['/dashboard']);
    } catch {
      this.router.navigate(['/login']);
    }
  }
}
