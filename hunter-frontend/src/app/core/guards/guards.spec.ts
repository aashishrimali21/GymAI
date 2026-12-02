import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';
import { profileGuard } from './profile.guard';
import { AuthService } from '../services/auth.service';

describe('Route Guards', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;
  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/member/dashboard' } as RouterStateSnapshot;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', [
      'isAuthenticated',
      'userRole',
      'isProfileComplete'
    ]);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy }
      ]
    });

    router = TestBed.inject(Router);
  });

  describe('authGuard', () => {
    it('should allow access when user is authenticated', () => {
      authServiceSpy.isAuthenticated.and.returnValue(true);
      const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
      expect(result).toBeTrue();
    });

    it('should redirect to /auth/login with returnUrl when not authenticated', () => {
      authServiceSpy.isAuthenticated.and.returnValue(false);
      const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState)) as UrlTree;
      expect(result instanceof UrlTree).toBeTrue();
      expect(result.toString()).toContain('/auth/login');
    });
  });

  describe('roleGuard', () => {
    it('should allow access when user role matches expected roles', () => {
      authServiceSpy.isAuthenticated.and.returnValue(true);
      authServiceSpy.userRole.and.returnValue('MEMBER');
      const routeWithRoles = { data: { roles: ['MEMBER', 'ADMIN'] } } as unknown as ActivatedRouteSnapshot;

      const result = TestBed.runInInjectionContext(() => roleGuard(routeWithRoles, mockState));
      expect(result).toBeTrue();
    });

    it('should block and redirect member trying to access admin dashboard', () => {
      authServiceSpy.isAuthenticated.and.returnValue(true);
      authServiceSpy.userRole.and.returnValue('MEMBER');
      const routeWithAdmin = { data: { roles: ['ADMIN'] } } as unknown as ActivatedRouteSnapshot;

      const result = TestBed.runInInjectionContext(() => roleGuard(routeWithAdmin, mockState)) as UrlTree;
      expect(result instanceof UrlTree).toBeTrue();
      expect(result.toString()).toContain('/member/dashboard');
    });
  });

  describe('profileGuard', () => {
    it('should allow member with complete profile to proceed', () => {
      authServiceSpy.userRole.and.returnValue('MEMBER');
      authServiceSpy.isProfileComplete.and.returnValue(true);

      const result = TestBed.runInInjectionContext(() => profileGuard(mockRoute, mockState));
      expect(result).toBeTrue();
    });

    it('should redirect member with incomplete profile to /member/profile', () => {
      authServiceSpy.userRole.and.returnValue('MEMBER');
      authServiceSpy.isProfileComplete.and.returnValue(false);

      const result = TestBed.runInInjectionContext(() => profileGuard(mockRoute, mockState)) as UrlTree;
      expect(result instanceof UrlTree).toBeTrue();
      expect(result.toString()).toContain('/member/profile');
      expect(result.queryParams['message']).toBe('incomplete_profile');
    });

    it('should allow TRAINER or ADMIN to bypass profileGuard', () => {
      authServiceSpy.userRole.and.returnValue('TRAINER');
      authServiceSpy.isProfileComplete.and.returnValue(false);

      let result = TestBed.runInInjectionContext(() => profileGuard(mockRoute, mockState));
      expect(result).toBeTrue();

      authServiceSpy.userRole.and.returnValue('ADMIN');
      result = TestBed.runInInjectionContext(() => profileGuard(mockRoute, mockState));
      expect(result).toBeTrue();
    });
  });
});
