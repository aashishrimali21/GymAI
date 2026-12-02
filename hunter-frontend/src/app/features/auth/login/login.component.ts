import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card awaken-card">
        <div class="auth-header">
          <div class="brand-badge awaken-badge awaken-badge-cyan">AWAKEN GYMAI</div>
          <h2>Welcome Back</h2>
          <p class="subtitle">Enter your credentials to access your fitness & training hub</p>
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

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="awaken-form-group">
            <label for="email" class="awaken-label">Email Address</label>
            <input
              id="email"
              type="email"
              autocomplete="email"
              formControlName="email"
              class="awaken-input"
              placeholder="e.g. user@gymai.com"
              [class.invalid]="isFieldInvalid('email')"
            />
            @if (isFieldInvalid('email')) {
              <span class="field-error">Please enter a valid email address</span>
            }
          </div>

          <div class="awaken-form-group">
            <div class="label-row">
              <label for="password" class="awaken-label">Password</label>
              <a routerLink="/auth/forgot-password" class="forgot-link">Forgot password?</a>
            </div>
            <input
              id="password"
              type="password"
              autocomplete="current-password"
              formControlName="password"
              class="awaken-input"
              placeholder="••••••••"
              [class.invalid]="isFieldInvalid('password')"
            />
            @if (isFieldInvalid('password')) {
              <span class="field-error">Password is required</span>
            }
          </div>

          <button type="submit" class="awaken-btn awaken-btn-primary btn-block" [disabled]="loginForm.invalid || isLoading">
            @if (isLoading) {
              <span>Authenticating...</span>
            } @else {
              <span>Sign In to AWAKEN →</span>
            }
          </button>
        </form>

        <div class="auth-footer">
          <p>Don't have an account? <a routerLink="/auth/register" class="create-account-link">Create New Account</a></p>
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
    .label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .forgot-link {
      font-size: 0.8rem;
      color: var(--awaken-cyan);
      text-decoration: underline;
      cursor: pointer;
      transition: var(--awaken-transition);
    }
    .forgot-link:hover {
      color: #38bdf8;
      text-shadow: 0 0 8px rgba(0, 242, 254, 0.4);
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
    .auth-footer a, .create-account-link {
      color: var(--awaken-cyan);
      font-weight: 600;
      text-decoration: underline;
      cursor: pointer;
      display: inline-block;
      transition: var(--awaken-transition);
    }
    .auth-footer a:hover, .create-account-link:hover {
      color: #38bdf8;
      text-shadow: 0 0 8px rgba(0, 242, 254, 0.4);
    }
  `]
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  errorMessage: string | null = null;
  successMessage: string | null = null;
  isLoading = false;

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor() {
    this.route.queryParams.subscribe((params) => {
      if (params['registered'] === 'true') {
        this.successMessage = 'Registration successful! Please sign in with your credentials.';
      }
    });
  }

  isFieldInvalid(field: string): boolean {
    const ctrl = this.loginForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage = null;
    this.isLoading = true;

    const { email, password } = this.loginForm.value;

    this.authService.login({ email, password }).subscribe({
      next: () => {
        this.isLoading = false;
        const returnUrl = this.route.snapshot.queryParams['returnUrl'];
        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
        } else {
          this.authService.navigateToDashboard();
        }
      },
      error: (err) => {
        this.isLoading = false;
        if (err.status === 401) {
          this.errorMessage = 'Invalid email or password. Please try again.';
        } else if (err.error?.message) {
          this.errorMessage = err.error.message;
        } else if (err.error?.error) {
          this.errorMessage = err.error.error;
        } else {
          this.errorMessage = 'An error occurred during login. Please verify connection.';
        }
      }
    });
  }
}
