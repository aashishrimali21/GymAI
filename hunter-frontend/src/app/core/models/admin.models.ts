import { MemberSummaryResponse } from './trainer.models';

export interface DashboardStatsResponse {
  totalMembers: number;
  activeMembers: number;
  totalTrainers: number;
  activeMemberships: number;
  expiredMemberships: number;
  totalMembershipPlans: number;
}

export interface UserStatusUpdateRequest {
  isActive: boolean;
}

export interface AssignTrainerRequest {
  trainerId: number;
}

export interface CreateTrainerRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  specialization?: string;
  experienceYears?: number;
  bio?: string;
}

export interface MembershipPlanRequest {
  planName: string;
  durationDays: number;
  price: number;
  description?: string;
}

export interface MembershipPlanResponse {
  planId?: number;
  id?: number;
  planName: string;
  durationDays: number;
  price: number;
  description?: string;
  isActive: boolean;
}

export interface TrainerSummaryResponse {
  userId?: number;
  id?: number;
  fullName: string;
  email: string;
  phone?: string;
  isActive: boolean;
  specialization?: string;
  experienceYears?: number;
  assignedMemberCount: number;
}

export interface PagedResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface AiModelInfo {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
}

export interface AssignAiModelRequest {
  algorithm: 'RULE_BASED' | 'DECISION_TREE' | 'RANDOM_FOREST';
}

export type { MemberSummaryResponse };
