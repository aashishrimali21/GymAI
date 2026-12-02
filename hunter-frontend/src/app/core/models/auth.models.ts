export type Role = 'ADMIN' | 'TRAINER' | 'MEMBER';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  userId: number;
  fullName: string;
  email: string;
  role: Role;
  profileComplete?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  role: Role;
}

export interface ApiResponse {
  success: boolean;
  message: string;
  timestamp?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
