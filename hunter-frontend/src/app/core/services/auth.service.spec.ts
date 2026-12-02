import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { AuthResponse, ApiResponse } from '../models/auth.models';

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    localStorage.clear();
    routerSpy = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree']);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy }
      ]
    });

    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('should be created with initial unauthenticated state', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.userRole()).toBeNull();
  });

  it('should login, store session in localStorage, and update signals', () => {
    const mockAuthResponse: AuthResponse = {
      accessToken: 'test-jwt-token-12345',
      tokenType: 'Bearer',
      userId: 101,
      fullName: 'Priya Member',
      email: 'priya.member@gymai.com',
      role: 'MEMBER',
      profileComplete: false
    };

    service.login({ email: 'priya.member@gymai.com', password: 'Member@123' }).subscribe((res) => {
      expect(res).toEqual(mockAuthResponse);
    });

    const req = httpTesting.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush(mockAuthResponse);

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.getToken()).toBe('test-jwt-token-12345');
    expect(service.currentUser()?.email).toBe('priya.member@gymai.com');
    expect(service.userRole()).toBe('MEMBER');
    expect(localStorage.getItem('gymai_access_token')).toBe('test-jwt-token-12345');
  });

  it('should register with MEMBER-only role payload', () => {
    const mockResponse: ApiResponse = {
      success: true,
      message: 'Registration successful. You can now log in.'
    };

    service.register({
      fullName: 'New Member',
      email: 'new@example.com',
      password: 'Password@123',
      phone: '1234567890'
    }).subscribe((res) => {
      expect(res.success).toBeTrue();
    });

    const req = httpTesting.expectOne('/api/auth/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.role).toBe('MEMBER');
    req.flush(mockResponse);
  });

  it('should logout, clear localStorage, and redirect to /auth/login', () => {
    localStorage.setItem('gymai_access_token', 'test-token');
    service.token.set('test-token');

    service.logout();

    expect(service.isAuthenticated()).toBeFalse();
    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(localStorage.getItem('gymai_access_token')).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('should navigate to appropriate dashboard based on user role', () => {
    // Member
    service.currentUser.set({
      id: 1,
      fullName: 'Member User',
      email: 'm@gymai.com',
      role: 'MEMBER',
      isActive: true,
      isEmailVerified: true
    });
    service.navigateToDashboard();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/member/dashboard']);

    // Trainer
    service.currentUser.set({
      id: 2,
      fullName: 'Trainer User',
      email: 't@gymai.com',
      role: 'TRAINER',
      isActive: true,
      isEmailVerified: true
    });
    service.navigateToDashboard();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/trainer/dashboard']);

    // Admin
    service.currentUser.set({
      id: 3,
      fullName: 'Admin User',
      email: 'a@gymai.com',
      role: 'ADMIN',
      isActive: true,
      isEmailVerified: true
    });
    service.navigateToDashboard();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin/dashboard']);
  });

  it('should update and persist profileComplete state', () => {
    expect(service.isProfileComplete()).toBeFalse();

    service.setProfileComplete(true);
    expect(service.isProfileComplete()).toBeTrue();
    expect(localStorage.getItem('gymai_profile_complete')).toBe('true');

    service.setProfileComplete(false);
    expect(service.isProfileComplete()).toBeFalse();
    expect(localStorage.getItem('gymai_profile_complete')).toBe('false');
  });
});
