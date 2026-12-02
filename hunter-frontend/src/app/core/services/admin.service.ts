import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DashboardStatsResponse,
  MemberSummaryResponse,
  TrainerSummaryResponse,
  CreateTrainerRequest,
  MembershipPlanRequest,
  MembershipPlanResponse,
  PagedResponse
} from '../models/admin.models';
import { WorkoutChallengeResponse } from '../models/member.models';
import { ApiResponse } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/admin`;

  getDashboardStats(): Observable<DashboardStatsResponse> {
    return this.http.get<DashboardStatsResponse>(`${this.apiUrl}/dashboard/stats`);
  }

  getAllMembers(page: number = 0, size: number = 10): Observable<PagedResponse<MemberSummaryResponse>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http.get<PagedResponse<MemberSummaryResponse>>(`${this.apiUrl}/members`, { params });
  }

  getMemberById(userId: number): Observable<MemberSummaryResponse> {
    return this.http.get<MemberSummaryResponse>(`${this.apiUrl}/members/${userId}`);
  }

  updateMemberStatus(userId: number, isActive: boolean): Observable<ApiResponse> {
    return this.http.patch<ApiResponse>(`${this.apiUrl}/members/${userId}/status`, { isActive });
  }

  assignTrainer(memberId: number, trainerId: number): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/members/${memberId}/assign-trainer`, { trainerId });
  }

  getAllTrainers(page: number = 0, size: number = 10): Observable<PagedResponse<TrainerSummaryResponse>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http.get<PagedResponse<TrainerSummaryResponse>>(`${this.apiUrl}/trainers`, { params });
  }

  createTrainer(request: CreateTrainerRequest): Observable<TrainerSummaryResponse> {
    return this.http.post<TrainerSummaryResponse>(`${this.apiUrl}/trainers`, request);
  }

  updateTrainerStatus(userId: number, isActive: boolean): Observable<ApiResponse> {
    return this.http.patch<ApiResponse>(`${this.apiUrl}/trainers/${userId}/status`, { isActive });
  }

  getAllMembershipPlans(): Observable<MembershipPlanResponse[]> {
    return this.http.get<MembershipPlanResponse[]>(`${this.apiUrl}/membership-plans`);
  }

  createMembershipPlan(request: MembershipPlanRequest): Observable<MembershipPlanResponse> {
    return this.http.post<MembershipPlanResponse>(`${this.apiUrl}/membership-plans`, request);
  }

  updateMembershipPlan(planId: number, request: MembershipPlanRequest): Observable<MembershipPlanResponse> {
    return this.http.put<MembershipPlanResponse>(`${this.apiUrl}/membership-plans/${planId}`, request);
  }

  deactivateMembershipPlan(planId: number): Observable<ApiResponse> {
    return this.http.delete<ApiResponse>(`${this.apiUrl}/membership-plans/${planId}`);
  }

  getAiModels(): Observable<import('../models/admin.models').AiModelInfo[]> {
    return this.http.get<import('../models/admin.models').AiModelInfo[]>(`${this.apiUrl}/ai/models`);
  }

  assignAiModelToMember(memberId: number, algorithm: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/members/${memberId}/assign-ai-model`, { algorithm });
  }

  getAllChallengeResults(): Observable<WorkoutChallengeResponse[]> {
    return this.http.get<WorkoutChallengeResponse[]>(`${this.apiUrl}/challenges/results`);
  }
}
