import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { AppComponent } from './app.component';
import { AuthService } from './core/services/auth.service';
import { User } from './core/models/auth.models';

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;
  let authServiceStub: Partial<AuthService>;

  const mockUser: User = {
    id: 1,
    fullName: 'Ashish Hunter',
    email: 'ashish@gymai.com',
    role: 'MEMBER',
    isActive: true,
    isEmailVerified: true
  };

  beforeEach(async () => {
    authServiceStub = {
      currentUser: signal<User | null>(mockUser),
      isAuthenticated: signal<boolean>(true),
      logout: jasmine.createSpy('logout')
    };

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
  });

  it('should create the AWAKEN app shell', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(component.title).toBe('AWAKEN GymAI');
    expect(component.userInitials).toBe('AH');
  });

  it('should display brand logo and role links when authenticated', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('AWAKEN');
    expect(compiled.textContent).toContain('GYMAI');
    expect(compiled.textContent).toContain('Ashish Hunter');
    expect(compiled.textContent).toContain('MEMBER');
  });

  it('should trigger logout when exit button clicked', () => {
    fixture.detectChanges();
    component.logout();
    expect(authServiceStub.logout).toHaveBeenCalled();
  });
});
