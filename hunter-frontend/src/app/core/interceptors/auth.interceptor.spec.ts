import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getToken', 'logout']);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach Authorization Bearer token to protected requests', () => {
    authServiceSpy.getToken.and.returnValue('my-jwt-token-xyz');

    http.get('/api/member/profile').subscribe();

    const req = httpTesting.expectOne('/api/member/profile');
    expect(req.request.headers.has('Authorization')).toBeTrue();
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-jwt-token-xyz');
    req.flush({});
  });

  it('should NOT attach token to public auth endpoints', () => {
    authServiceSpy.getToken.and.returnValue('my-jwt-token-xyz');

    http.post('/api/auth/login', {}).subscribe();

    const req = httpTesting.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('should trigger logout when backend returns 401 Unauthorized', () => {
    authServiceSpy.getToken.and.returnValue('expired-jwt-token');

    http.get('/api/member/profile').subscribe({
      next: () => fail('Expected error'),
      error: (err) => {
        expect(err.status).toBe(401);
      }
    });

    const req = httpTesting.expectOne('/api/member/profile');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logout).toHaveBeenCalled();
  });
});
