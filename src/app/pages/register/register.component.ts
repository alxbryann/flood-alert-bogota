import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  submitting = false;
  errorMsg = '';
  successMsg = '';

  readonly form = this.fb.nonNullable.group({
    full_name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMsg = '';
    this.successMsg = '';
    const { email, password, full_name } = this.form.getRawValue();

    this.auth.register(email, password, full_name).subscribe({
      next: (res) => {
        this.submitting = false;
        if (res.access_token && res.refresh_token) {
          this.router.navigate(['/dashboard']);
          return;
        }
        this.successMsg = res.message || 'Revisa tu correo para confirmar la cuenta.';
      },
      error: (err) => {
        this.submitting = false;
        this.errorMsg = err.error?.error || 'No se pudo registrar.';
      },
    });
  }
}
