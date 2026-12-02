import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', [
      'login',
      'navigateToDashboard'
    ]);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    spyOn(router, 'navigateByUrl');

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create login component with invalid form initially', () => {
    expect(component).toBeTruthy();
    expect(component.loginForm.valid).toBeFalse();
  });

  it('should validate email format and password required', () => {
    const emailCtrl = component.loginForm.get('email');
    const passCtrl = component.loginForm.get('password');

    emailCtrl?.setValue('invalid-email');
    expect(emailCtrl?.valid).toBeFalse();

    emailCtrl?.setValue('valid@gymai.com');
    expect(emailCtrl?.valid).toBeTrue();

    passCtrl?.setValue('');
    expect(passCtrl?.valid).toBeFalse();

    passCtrl?.setValue('password123');
    expect(passCtrl?.valid).toBeTrue();
  });

  it('should call AuthService.login and navigate on submit', () => {
    authServiceSpy.login.and.returnValue(
      of({
        accessToken: 'token-abc',
        tokenType: 'Bearer',
        userId: 1,
        fullName: 'Test User',
        email: 'test@gymai.com',
        role: 'MEMBER'
      })
    );

    component.loginForm.patchValue({
      email: 'test@gymai.com',
      password: 'Password@123'
    });

    component.onSubmit();

    expect(authServiceSpy.login).toHaveBeenCalledWith({
      email: 'test@gymai.com',
      password: 'Password@123'
    });
    expect(authServiceSpy.navigateToDashboard).toHaveBeenCalled();
  });

  it('should display error message on 401 response', () => {
    authServiceSpy.login.and.returnValue(
      throwError(() => ({ status: 401, error: { message: 'Invalid credentials' } }))
    );

    component.loginForm.patchValue({
      email: 'wrong@gymai.com',
      password: 'WrongPassword'
    });

    component.onSubmit();

    expect(component.errorMessage).toContain('Invalid email or password');
  });
});
