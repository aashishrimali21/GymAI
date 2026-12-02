import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Role } from '../models/auth.models';

export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const expectedRoles = (route.data?.['roles'] as Role[]) || [];
  const currentRole = authService.userRole();

  if (!authService.isAuthenticated() || !currentRole) {
    return router.createUrlTree(['/auth/login'], {
      queryParams: { returnUrl: state.url }
    });
  }

  if (expectedRoles.length === 0 || expectedRoles.includes(currentRole)) {
    return true;
  }

  // Access denied for this role -> redirect to appropriate role dashboard
  if (currentRole === 'ADMIN') {
    return router.createUrlTree(['/admin/dashboard']);
  } else if (currentRole === 'TRAINER') {
    return router.createUrlTree(['/trainer/dashboard']);
  } else if (currentRole === 'MEMBER') {
    return router.createUrlTree(['/member/dashboard']);
  }

  return router.createUrlTree(['/auth/login']);
};
