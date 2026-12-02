import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../../core/services/auth.service';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['register']);

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create register component with invalid form initially', () => {
    expect(component).toBeTruthy();
    expect(component.registerForm.valid).toBeFalse();
  });

  it('should validate password mismatch', () => {
    component.registerForm.patchValue({
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'Password@123',
      confirmPassword: 'DifferentPassword@123'
    });

    expect(component.registerForm.hasError('passwordMismatch')).toBeTrue();
  });

  it('should submit registration and navigate to login on success', () => {
    authServiceSpy.register.and.returnValue(
      of({ success: true, message: 'Registration successful' })
    );

    component.registerForm.patchValue({
      fullName: 'Valid User',
      email: 'valid@example.com',
      phone: '9876543210',
      password: 'Password@123',
      confirmPassword: 'Password@123'
    });

    component.onSubmit();

    expect(authServiceSpy.register).toHaveBeenCalledWith({
      fullName: 'Valid User',
      email: 'valid@example.com',
      phone: '9876543210',
      password: 'Password@123'
    });
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], {
      queryParams: { registered: 'true' }
    });
  });

  it('should display error banner on 409 conflict duplicate email', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => ({ status: 409, error: { message: 'Duplicate email' } }))
    );

    component.registerForm.patchValue({
      fullName: 'Existing User',
      email: 'existing@example.com',
      password: 'Password@123',
      confirmPassword: 'Password@123'
    });

    component.onSubmit();

    expect(component.errorMessage).toContain('already exists');
  });
});
