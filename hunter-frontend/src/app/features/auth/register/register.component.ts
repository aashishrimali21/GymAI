import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  if (password && confirmPassword && password !== confirmPassword) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card awaken-card">
        <div class="auth-header">
          <div class="brand-badge awaken-badge awaken-badge-cyan">AWAKEN GYMAI</div>
          <h2>Create Account</h2>
          <p class="subtitle">Join as a Gym Member to track fitness metrics, log workouts, and access AI-assisted training routines</p>
        </div>

        @if (errorMessage) {
          <div class="awaken-alert awaken-alert-error">
            <span>⚠️ {{ errorMessage }}</span>
          </div>
        }

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
          <div class="awaken-form-group">
            <label for="fullName" class="awaken-label">Full Name</label>
            <input
              id="fullName"
              type="text"
              autocomplete="name"
              formControlName="fullName"
              class="awaken-input"
              placeholder="e.g. Priya Sharma"
              [class.invalid]="isFieldInvalid('fullName')"
            />
            @if (isFieldInvalid('fullName')) {
              <span class="field-error">Full name is required (min 2 characters)</span>
            }
          </div>

          <div class="awaken-form-group">
            <label for="email" class="awaken-label">Email Address</label>
            <input
              id="email"
              type="email"
              autocomplete="email"
              formControlName="email"
              class="awaken-input"
              placeholder="e.g. priya@example.com"
              [class.invalid]="isFieldInvalid('email')"
            />
            @if (isFieldInvalid('email')) {
              <span class="field-error">Please enter a valid email address</span>
            }
          </div>

          <div class="awaken-form-group">
            <label for="phone" class="awaken-label">Phone Number (Optional)</label>
            <input
              id="phone"
              type="tel"
              autocomplete="tel"
              formControlName="phone"
              class="awaken-input"
              placeholder="e.g. 9876543210 (10 digits)"
              [class.invalid]="isFieldInvalid('phone')"
            />
            @if (isFieldInvalid('phone')) {
              <span class="field-error">Phone number must contain exactly 10 digits</span>
            }
          </div>

          <div class="form-row">
            <div class="awaken-form-group col-half">
              <label for="password" class="awaken-label">Password</label>
              <input
                id="password"
                type="password"
                autocomplete="new-password"
                formControlName="password"
                class="awaken-input"
                placeholder="Min 8 chars"
                [class.invalid]="isFieldInvalid('password')"
              />
              @if (isFieldInvalid('password')) {
                <span class="field-error">Min 8 characters</span>
              }
            </div>

            <div class="awaken-form-group col-half">
              <label for="confirmPassword" class="awaken-label">Confirm</label>
              <input
                id="confirmPassword"
                type="password"
                autocomplete="new-password"
                formControlName="confirmPassword"
                class="awaken-input"
                placeholder="Re-enter"
                [class.invalid]="isFieldInvalid('confirmPassword') || registerForm.hasError('passwordMismatch')"
              />
              @if (registerForm.hasError('passwordMismatch') && registerForm.get('confirmPassword')?.touched) {
                <span class="field-error">Passwords do not match</span>
              }
            </div>
          </div>

          <div class="member-role-badge">
            <span class="badge-icon">✓</span> Account Tier: <strong>Gym Member (All-Access)</strong>
          </div>

          <div class="form-privacy-notice">
            <p>
              By creating an account, you acknowledge that your information will be processed as described in our
              <a routerLink="/privacy-policy" class="privacy-inline-link">Privacy Policy</a> and
              <a routerLink="/terms" class="privacy-inline-link">Terms of Service</a>.
            </p>
          </div>

          <button type="submit" class="awaken-btn awaken-btn-primary btn-block" [disabled]="registerForm.invalid || isLoading">
            @if (isLoading) {
              <span>Creating account...</span>
            } @else {
              <span>Complete Registration →</span>
            }
          </button>
        </form>

        <div class="auth-footer">
          <p>Already have an account? <a routerLink="/auth/login">Sign in</a></p>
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
      max-width: 460px;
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
      margin-bottom: 1.75rem;
    }
    .brand-badge {
      margin-bottom: 0.5rem;
    }
    .auth-header h2 {
      margin: 0;
      font-size: 1.75rem;
      font-family: var(--awaken-font-display);
      color: #ffffff;
    }
    .subtitle {
      margin-top: 0.4rem;
      color: var(--awaken-text-muted);
      font-size: 0.875rem;
      line-height: 1.4;
    }
    .form-row {
      display: flex;
      gap: 0.85rem;
    }
    .col-half {
      flex: 1;
    }
    .field-error {
      display: block;
      color: #f87171;
      font-size: 0.78rem;
      margin-top: 0.3rem;
    }
    input.invalid {
      border-color: #ef4444;
    }
    .member-role-badge {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: rgba(0, 242, 254, 0.08);
      border: 1px solid rgba(0, 242, 254, 0.2);
      padding: 0.65rem 0.85rem;
      border-radius: var(--awaken-radius-md);
      font-size: 0.85rem;
      color: var(--awaken-cyan);
      margin-bottom: 1rem;
    }
    .badge-icon {
      color: #34d399;
      font-weight: bold;
    }
    .form-privacy-notice {
      margin-bottom: 1.25rem;
      padding: 0.65rem 0.85rem;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid var(--awaken-border);
      border-radius: var(--awaken-radius-md);
    }
    .form-privacy-notice p {
      margin: 0;
      font-size: 0.78rem;
      color: var(--awaken-text-dim);
      line-height: 1.45;
    }
    .privacy-inline-link {
      color: var(--awaken-cyan);
      text-decoration: underline;
    }
    .privacy-inline-link:hover {
      color: #38bdf8;
    }
    .btn-block {
      width: 100%;
      padding: 0.85rem;
      font-size: 1rem;
      margin-top: 0.25rem;
    }
    .auth-footer {
      text-align: center;
      margin-top: 1.75rem;
      font-size: 0.875rem;
      color: var(--awaken-text-muted);
      border-top: 1px solid var(--awaken-border);
      padding-top: 1.25rem;
    }
    .auth-footer a, .auth-link {
      color: var(--awaken-cyan);
      font-weight: 600;
      text-decoration: underline;
      cursor: pointer;
      display: inline-block;
      transition: var(--awaken-transition);
    }
    .auth-footer a:hover, .auth-link:hover {
      color: #38bdf8;
      text-shadow: 0 0 8px rgba(0, 242, 254, 0.4);
    }
  `]
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  errorMessage: string | null = null;
  isLoading = false;

  registerForm: FormGroup = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^[0-9]{10}$/)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordMatchValidator }
  );

  isFieldInvalid(field: string): boolean {
    const ctrl = this.registerForm.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.errorMessage = null;
    this.isLoading = true;

    const { fullName, email, phone, password } = this.registerForm.value;

    this.authService
      .register({
        fullName,
        email,
        phone,
        password
      })
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.router.navigate(['/auth/login'], {
            queryParams: { registered: 'true' }
          });
        },
        error: (err) => {
          this.isLoading = false;
          if (err.status === 409) {
            this.errorMessage = 'An account with this email already exists.';
          } else if (err.error?.message) {
            this.errorMessage = err.error.message;
          } else {
            this.errorMessage = 'Registration failed. Please check your details and try again.';
          }
        }
      });
  }
}
