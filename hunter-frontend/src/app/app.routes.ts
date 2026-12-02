import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'auth/login',
    pathMatch: 'full'
  },
  // Top-level aliases for UX resilience
  { path: 'login', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: 'register', redirectTo: 'auth/register', pathMatch: 'full' },
  { path: 'join', redirectTo: 'auth/register', pathMatch: 'full' },
  { path: 'get-started', redirectTo: 'auth/register', pathMatch: 'full' },
  { path: 'forgot-password', redirectTo: 'auth/forgot-password', pathMatch: 'full' },
  { path: 'reset-password', redirectTo: 'auth/reset-password', pathMatch: 'full' },

  {
    path: 'auth/login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'auth/register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent)
  },
  {
    path: 'auth/forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      )
  },
  {
    path: 'auth/reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      )
  },
  // Public Informational & Compliance Routes
  {
    path: 'privacy-policy',
    loadComponent: () =>
      import('./features/public/privacy-policy/privacy-policy.component').then(
        (m) => m.PrivacyPolicyComponent
      )
  },
  {
    path: 'privacy',
    redirectTo: 'privacy-policy',
    pathMatch: 'full'
  },
  {
    path: 'terms',
    loadComponent: () =>
      import('./features/public/terms/terms.component').then(
        (m) => m.TermsComponent
      )
  },
  {
    path: 'terms-and-conditions',
    redirectTo: 'terms',
    pathMatch: 'full'
  },
  {
    path: 'cookie-policy',
    loadComponent: () =>
      import('./features/public/cookie-policy/cookie-policy.component').then(
        (m) => m.CookiePolicyComponent
      )
  },
  {
    path: 'refund-policy',
    loadComponent: () =>
      import('./features/public/refund-policy/refund-policy.component').then(
        (m) => m.RefundPolicyComponent
      )
  },
  {
    path: 'member/dashboard',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['MEMBER'] },
    loadComponent: () =>
      import('./features/member/dashboard/member-dashboard.component').then(
        (m) => m.MemberDashboardComponent
      )
  },
  {
    path: 'member/profile',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['MEMBER'] },
    loadComponent: () =>
      import('./features/member/profile-setup/member-profile.component').then(
        (m) => m.MemberProfileComponent
      )
  },
  {
    path: 'trainer/dashboard',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TRAINER'] },
    loadComponent: () =>
      import('./features/trainer/dashboard/trainer-dashboard.component').then(
        (m) => m.TrainerDashboardComponent
      )
  },
  {
    path: 'admin/dashboard',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    loadComponent: () =>
      import('./features/admin/dashboard/admin-dashboard.component').then(
        (m) => m.AdminDashboardComponent
      )
  },
  {
    path: '**',
    redirectTo: 'auth/login'
  }
];
