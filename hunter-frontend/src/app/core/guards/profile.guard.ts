import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const profileGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // If user is not a member (e.g. Admin or Trainer), profile completion is not required
  if (authService.userRole() !== 'MEMBER') {
    return true;
  }

  // If member has completed profile, allow access
  if (authService.isProfileComplete()) {
    return true;
  }

  // If member has not completed profile, redirect to profile setup
  return router.createUrlTree(['/member/profile'], {
    queryParams: { message: 'incomplete_profile' }
  });
};
