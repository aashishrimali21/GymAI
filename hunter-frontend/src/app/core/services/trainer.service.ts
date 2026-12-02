import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  TrainerProfileSetupRequest,
  MemberSummaryResponse,
  WorkoutPlanRequest,
  DietPlanRequest,
  AttendanceMarkRequest,
  TrainerDashboardStatsResponse,
  MemberTodayActivityResponse
} from '../models/trainer.models';
import {
  WorkoutPlanResponse,
  DietPlanResponse,
  ProgressLogResponse,
  AttendanceResponse,
  WorkoutChallengeResponse
} from '../models/member.models';
import { ApiResponse } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class TrainerService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/trainer`;

  setupProfile(request: TrainerProfileSetupRequest): Observable<ApiResponse> {
    return this.http.put<ApiResponse>(`${this.apiUrl}/profile`, request);
  }

  getTrainerStats(): Observable<TrainerDashboardStatsResponse> {
    return this.http.get<TrainerDashboardStatsResponse>(`${this.apiUrl}/stats`);
  }

  getAssignedMembers(): Observable<MemberSummaryResponse[]> {
    return this.http.get<MemberSummaryResponse[]>(`${this.apiUrl}/members`);
  }

  getMemberTodayActivity(memberId: number): Observable<MemberTodayActivityResponse> {
    return this.http.get<MemberTodayActivityResponse>(`${this.apiUrl}/members/${memberId}/today-activity`);
  }

  updateTrainerNotes(memberId: number, notes: string): Observable<ApiResponse> {
    return this.http.put<ApiResponse>(`${this.apiUrl}/members/${memberId}/notes`, { notes });
  }

  getTrainerNotes(memberId: number): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(`${this.apiUrl}/members/${memberId}/notes`);
  }

  assignAiModelToMember(memberId: number, algorithm: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/members/${memberId}/assign-ai-model`, { algorithm });
  }

  createWorkoutPlan(request: WorkoutPlanRequest): Observable<WorkoutPlanResponse> {
    return this.http.post<WorkoutPlanResponse>(`${this.apiUrl}/workout-plans`, request);
  }

  getWorkoutPlansForMember(memberId: number): Observable<WorkoutPlanResponse[]> {
    return this.http.get<WorkoutPlanResponse[]>(`${this.apiUrl}/workout-plans/member/${memberId}`);
  }

  createDietPlan(request: DietPlanRequest): Observable<DietPlanResponse> {
    return this.http.post<DietPlanResponse>(`${this.apiUrl}/diet-plans`, request);
  }

  getDietPlansForMember(memberId: number): Observable<DietPlanResponse[]> {
    return this.http.get<DietPlanResponse[]>(`${this.apiUrl}/diet-plans/member/${memberId}`);
  }

  getMemberProgress(memberId: number): Observable<ProgressLogResponse[]> {
    return this.http.get<ProgressLogResponse[]>(`${this.apiUrl}/members/${memberId}/progress`);
  }

  markAttendance(request: AttendanceMarkRequest): Observable<AttendanceResponse> {
    return this.http.post<AttendanceResponse>(`${this.apiUrl}/attendance`, request);
  }

  getMemberAttendance(memberId: number): Observable<AttendanceResponse[]> {
    return this.http.get<AttendanceResponse[]>(`${this.apiUrl}/attendance/member/${memberId}`);
  }

  getAssignedChallengeResults(): Observable<WorkoutChallengeResponse[]> {
    return this.http.get<WorkoutChallengeResponse[]>(`${this.apiUrl}/challenges/results`);
  }
}
