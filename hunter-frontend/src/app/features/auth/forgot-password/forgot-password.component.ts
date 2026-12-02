import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card awaken-card">
        <div class="auth-header">
          <div class="brand-badge awaken-badge awaken-badge-cyan">AWAKEN GYMAI</div>
          <h2>Reset Password</h2>
          <p class="subtitle">Enter your registered email address to receive a secure recovery link</p>
        </div>

        @if (errorMessage) {
          <div class="awaken-alert awaken-alert-error">
            <span>⚠️ {{ errorMessage }}</span>
          </div>
        }

        @if (successMessage) {
          <div class="awaken-alert awaken-alert-success">
            <span>✓ {{ successMessage }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="awaken-form-group">
            <label for="email" class="awaken-label">Email Address</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              class="awaken-input"
              placeholder="e.g. user@gymai.com"
              [class.invalid]="isFieldInvalid('email')"
            />
            @if (isFieldInvalid('email')) {
              <span class="field-error">Please enter a valid email address</span>
            }
          </div>

          <button type="submit" class="awaken-btn awaken-btn-primary btn-block" [disabled]="form.invalid || isLoading">
            @if (isLoading) {
              <span>Sending request...</span>
            } @else {
              <span>Send Recovery Link →</span>
            }
          </button>
        </form>

        <div class="auth-footer">
          <p>Remembered your password? <a routerLink="/auth/login">Back to Sign in</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      min-height: calc(100vh - 160px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2.5rem 1.5rem;
      background: radial-gradient(circle at top center, rgba(0, 242, 254, 0.05) 0%, transparent 70%);
    }
    .auth-card {
      width: 100%;
      max-width: 440px;
      padding: 2.5rem 2rem;
      border: 1px solid var(--awaken-border);
      background: var(--awaken-bg-card);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-radius: var(--awaken-radius-lg);
      box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.6);
    }
    .auth-header {
      text-align: center;
      margin-bottom: 2rem;
    }
    .brand-badge {
      margin-bottom: 0.75rem;
    }
    .auth-header h2 {
      margin: 0;
      font-size: 1.75rem;
      font-family: var(--awaken-font-display);
      color: #ffffff;
    }
    .subtitle {
      margin-top: 0.5rem;
      color: var(--awaken-text-muted);
      font-size: 0.9rem;
      line-height: 1.4;
    }
    .btn-block {
      width: 100%;
      padding: 0.85rem;
      font-size: 1rem;
      margin-top: 0.75rem;
    }
    .field-error {
      display: block;
      color: #f87171;
      font-size: 0.8rem;
      margin-top: 0.35rem;
    }
    input.invalid {
      border-color: #ef4444;
    }
    .auth-footer {
      text-align: center;
      margin-top: 2rem;
      font-size: 0.875rem;
      color: var(--awaken-text-muted);
      border-top: 1px solid var(--awaken-border);
      padding-top: 1.25rem;
    }
    .auth-footer a {
      color: var(--awaken-cyan);
      font-weight: 600;
      text-decoration: underline;
      cursor: pointer;
      display: inline-block;
      transition: var(--awaken-transition);
    }
    .auth-footer a:hover {
      color: #38bdf8;
      text-shadow: 0 0 8px rgba(0, 242, 254, 0.4);
    }
  `]
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  errorMessage: string | null = null;
  successMessage: string | null = null;
  isLoading = false;

  form: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  isFieldInvalid(field: string): boolean {
    const ctrl = this.form.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage = null;
    this.successMessage = null;
    this.isLoading = true;

    this.authService.forgotPassword({ email: this.form.value.email }).subscribe({
      next: (res) => {
        this.isLoading = false;
        this.successMessage = res.message || 'If an account exists, a reset link has been dispatched.';
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Failed to process request.';
      }
    });
  }
}
