import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  if (password && confirmPassword && password !== confirmPassword) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card awaken-card">
        <div class="auth-header">
          <div class="brand-badge awaken-badge awaken-badge-cyan">AWAKEN GYMAI</div>
          <h2>Set New Password</h2>
          <p class="subtitle">Enter your security token and configure your new password</p>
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

        @if (!successMessage) {
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="awaken-form-group">
              <label for="token" class="awaken-label">Reset Token</label>
              <input
                id="token"
                type="text"
                formControlName="token"
                class="awaken-input"
                placeholder="Paste token from email"
                [class.invalid]="isFieldInvalid('token')"
              />
              @if (isFieldInvalid('token')) {
                <span class="field-error">Reset token is required</span>
              }
            </div>

            <div class="awaken-form-group">
              <label for="newPassword" class="awaken-label">New Password</label>
              <input
                id="newPassword"
                type="password"
                formControlName="newPassword"
                class="awaken-input"
                placeholder="At least 6 characters"
                [class.invalid]="isFieldInvalid('newPassword')"
              />
              @if (isFieldInvalid('newPassword')) {
                <span class="field-error">Password must be at least 6 characters</span>
              }
            </div>

            <div class="awaken-form-group">
              <label for="confirmPassword" class="awaken-label">Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                formControlName="confirmPassword"
                class="awaken-input"
                placeholder="Re-enter new password"
                [class.invalid]="isFieldInvalid('confirmPassword') || form.hasError('passwordMismatch')"
              />
              @if (form.hasError('passwordMismatch') && form.get('confirmPassword')?.touched) {
                <span class="field-error">Passwords do not match</span>
              }
            </div>

            <button type="submit" class="awaken-btn awaken-btn-primary btn-block" [disabled]="form.invalid || isLoading">
              @if (isLoading) {
                <span>Updating password...</span>
              } @else {
                <span>Update Password →</span>
              }
            </button>
          </form>
        }

        <div class="auth-footer">
          <p><a routerLink="/auth/login">Back to Sign in</a></p>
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
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  errorMessage: string | null = null;
  successMessage: string | null = null;
  isLoading = false;

  form: FormGroup = this.fb.group(
    {
      token: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordMatchValidator }
  );

  ngOnInit(): void {
    const token = this.route.snapshot.queryParams['token'];
    if (token) {
      this.form.patchValue({ token });
    }
  }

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

    const { token, newPassword } = this.form.value;

    this.authService.resetPassword({ token, newPassword }).subscribe({
      next: (res) => {
        this.isLoading = false;
        this.successMessage = res.message || 'Password reset successfully! You can now sign in with your new password.';
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Invalid or expired token.';
      }
    });
  }
}
