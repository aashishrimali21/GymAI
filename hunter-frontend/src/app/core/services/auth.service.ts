import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  ApiResponse,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  User,
  Role
} from '../models/auth.models';

const TOKEN_KEY = 'gymai_access_token';
const USER_KEY = 'gymai_current_user';
const PROFILE_STATUS_KEY = 'gymai_profile_complete';

interface JwtPayload {
  sub?: string;
  userId?: number;
  role?: Role;
  exp?: number;
  iat?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/auth`;

  // Signals for reactive state
  readonly token = signal<string | null>(null);
  readonly currentUser = signal<User | null>(null);
  readonly isProfileComplete = signal<boolean>(false);

  readonly isAuthenticated = computed(() => {
    const t = this.token();
    if (!t) return false;
    return !this.isTokenExpired(t);
  });

  readonly userRole = computed<Role | null>(() => {
    return this.currentUser()?.role ?? null;
  });

  constructor() {
    this.initAuthState();
  }

  private initAuthState(): void {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken || this.isTokenExpired(storedToken)) {
      this.clearStorageAndSignals();
      return;
    }

    const payload = this.decodeJwt(storedToken);
    let storedUser = this.getStoredUser();

    // If stored user is missing or role mismatch, construct from validated JWT payload
    if (!storedUser && payload?.sub && payload?.role) {
      storedUser = {
        id: payload.userId || 0,
        fullName: payload.sub.split('@')[0],
        email: payload.sub,
        role: payload.role,
        isActive: true,
        isEmailVerified: true
      };
      localStorage.setItem(USER_KEY, JSON.stringify(storedUser));
    } else if (storedUser && payload?.role && storedUser.role !== payload.role) {
      storedUser.role = payload.role;
      localStorage.setItem(USER_KEY, JSON.stringify(storedUser));
    }

    if (storedUser) {
      this.token.set(storedToken);
      this.currentUser.set(storedUser);
      this.isProfileComplete.set(this.getStoredProfileStatus());
    } else {
      this.clearStorageAndSignals();
    }
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, request).pipe(
      tap((res) => {
        this.saveAuthSession(res);
      })
    );
  }

  register(data: { fullName: string; email: string; password: string; phone?: string }): Observable<ApiResponse> {
    // Public registration is strictly for MEMBER
    const payload: RegisterRequest = {
      fullName: data.fullName,
      email: data.email,
      password: data.password,
      phone: data.phone,
      role: 'MEMBER'
    };
    return this.http.post<ApiResponse>(`${this.apiUrl}/register`, payload);
  }

  forgotPassword(request: ForgotPasswordRequest): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/forgot-password`, request);
  }

  resetPassword(request: ResetPasswordRequest): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/reset-password`, request);
  }

  logout(): void {
    this.clearStorageAndSignals();
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    const t = this.token();
    if (!t || this.isTokenExpired(t)) {
      if (t) this.clearStorageAndSignals();
      return null;
    }
    return t;
  }

  setProfileComplete(status: boolean): void {
    this.isProfileComplete.set(status);
    localStorage.setItem(PROFILE_STATUS_KEY, JSON.stringify(status));
  }

  navigateToDashboard(): void {
    const role = this.userRole();
    if (role === 'ADMIN') {
      this.router.navigate(['/admin/dashboard']);
    } else if (role === 'TRAINER') {
      this.router.navigate(['/trainer/dashboard']);
    } else if (role === 'MEMBER') {
      this.router.navigate(['/member/dashboard']);
    } else {
      this.router.navigate(['/auth/login']);
    }
  }

  private saveAuthSession(auth: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, auth.accessToken);
    const user: User = {
      id: auth.userId,
      fullName: auth.fullName,
      email: auth.email,
      role: auth.role,
      isActive: true,
      isEmailVerified: true
    };
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    const profileDone = auth.profileComplete === true;
    localStorage.setItem(PROFILE_STATUS_KEY, JSON.stringify(profileDone));

    this.token.set(auth.accessToken);
    this.currentUser.set(user);
    this.isProfileComplete.set(profileDone);
  }

  private clearStorageAndSignals(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(PROFILE_STATUS_KEY);

    this.token.set(null);
    this.currentUser.set(null);
    this.isProfileComplete.set(false);
  }

  private isTokenExpired(token: string): boolean {
    const payload = this.decodeJwt(token);
    if (!payload || !payload.exp) return false;
    return payload.exp * 1000 < Date.now();
  }

  private decodeJwt(token: string): JwtPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload) as JwtPayload;
    } catch {
      return null;
    }
  }

  private getStoredUser(): User | null {
    const data = localStorage.getItem(USER_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data) as User;
    } catch {
      return null;
    }
  }

  private getStoredProfileStatus(): boolean {
    const data = localStorage.getItem(PROFILE_STATUS_KEY);
    return data ? JSON.parse(data) === true : false;
  }
}
