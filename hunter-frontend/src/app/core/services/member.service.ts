import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MemberProfileResponse,
  MemberProfileSetupRequest,
  BmiResponse,
  BodyFatResponse,
  NutritionRequirementResponse,
  WorkoutPlanResponse,
  DietPlanResponse,
  ProgressLogRequest,
  ProgressLogResponse,
  AttendanceResponse,
  PaymentResponse,
  AiRecommendationRequest,
  AiAssistantQueryRequest,
  AiAssistantQueryResponse,
  WorkoutChallengeResponse
} from '../models/member.models';
import { ApiResponse } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class MemberService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/member`;

  // Profile
  getProfile(): Observable<MemberProfileResponse> {
    return this.http.get<MemberProfileResponse>(`${this.apiUrl}/profile`);
  }

  setupProfile(request: MemberProfileSetupRequest): Observable<ApiResponse> {
    return this.http.put<ApiResponse>(`${this.apiUrl}/profile`, request);
  }

  // Calculators
  calculateBmi(): Observable<BmiResponse> {
    return this.http.get<BmiResponse>(`${this.apiUrl}/calculators/bmi`);
  }

  getBmi(): Observable<BmiResponse> {
    return this.calculateBmi();
  }

  calculateBodyFat(): Observable<BodyFatResponse> {
    return this.http.get<BodyFatResponse>(`${this.apiUrl}/calculators/body-fat`);
  }

  getBodyFat(): Observable<BodyFatResponse> {
    return this.calculateBodyFat();
  }

  calculateNutritionRequirements(): Observable<NutritionRequirementResponse> {
    return this.http.get<NutritionRequirementResponse>(`${this.apiUrl}/calculators/nutrition`);
  }

  getNutritionRequirements(): Observable<NutritionRequirementResponse> {
    return this.calculateNutritionRequirements();
  }

  // Plans
  getMyWorkoutPlans(): Observable<WorkoutPlanResponse[]> {
    return this.http.get<WorkoutPlanResponse[]>(`${this.apiUrl}/workout-plans`);
  }

  getMyDietPlans(): Observable<DietPlanResponse[]> {
    return this.http.get<DietPlanResponse[]>(`${this.apiUrl}/diet-plans`);
  }

  // Progress
  addProgressLog(request: ProgressLogRequest): Observable<ProgressLogResponse> {
    return this.http.post<ProgressLogResponse>(`${this.apiUrl}/progress`, request);
  }

  getMyProgressHistory(): Observable<ProgressLogResponse[]> {
    return this.http.get<ProgressLogResponse[]>(`${this.apiUrl}/progress`);
  }

  // Attendance & Payments
  getMyAttendance(): Observable<AttendanceResponse[]> {
    return this.http.get<AttendanceResponse[]>(`${this.apiUrl}/attendance`);
  }

  getMyPayments(): Observable<PaymentResponse[]> {
    return this.http.get<PaymentResponse[]>(`${this.apiUrl}/payments`);
  }

  // AI Recommendations
  generateAiWorkoutPlan(request: AiRecommendationRequest = { algorithm: 'RULE_BASED' }): Observable<WorkoutPlanResponse> {
    return this.http.post<WorkoutPlanResponse>(`${this.apiUrl}/ai/workout-plan`, request);
  }

  generateAiWorkout(request: AiRecommendationRequest = { algorithm: 'RULE_BASED' }): Observable<WorkoutPlanResponse> {
    return this.generateAiWorkoutPlan(request);
  }

  generateAiDietPlan(request: AiRecommendationRequest = { algorithm: 'RULE_BASED' }): Observable<DietPlanResponse> {
    return this.http.post<DietPlanResponse>(`${this.apiUrl}/ai/diet-plan`, request);
  }

  generateAiDiet(request: AiRecommendationRequest = { algorithm: 'RULE_BASED' }): Observable<DietPlanResponse> {
    return this.generateAiDietPlan(request);
  }

  // Personal AI Assistant Customization
  updateAiAssistantName(name: string): Observable<ApiResponse> {
    return this.http.patch<ApiResponse>(`${this.apiUrl}/ai/assistant-name`, { name });
  }

  // Gemini-Style AI Assistant / Search
  askAiAssistant(request: AiAssistantQueryRequest): Observable<AiAssistantQueryResponse> {
    return this.http.post<AiAssistantQueryResponse>(`${this.apiUrl}/ai/assistant`, request);
  }

  // AWAKEN Daily Workout Challenges
  getTodayChallenge(): Observable<WorkoutChallengeResponse> {
    return this.http.get<WorkoutChallengeResponse>(`${this.apiUrl}/challenge/today`);
  }

  acceptChallenge(challengeId: number): Observable<WorkoutChallengeResponse> {
    return this.http.post<WorkoutChallengeResponse>(`${this.apiUrl}/challenge/${challengeId}/accept`, {});
  }

  updateChallengeProgress(challengeId: number, progress: number): Observable<WorkoutChallengeResponse> {
    return this.http.post<WorkoutChallengeResponse>(`${this.apiUrl}/challenge/${challengeId}/progress`, { progress });
  }

  completeChallenge(challengeId: number): Observable<WorkoutChallengeResponse> {
    return this.http.post<WorkoutChallengeResponse>(`${this.apiUrl}/challenge/${challengeId}/complete`, {});
  }

  submitChallengeResult(challengeId: number, completedQuantity: number): Observable<WorkoutChallengeResponse> {
    return this.http.post<WorkoutChallengeResponse>(`${this.apiUrl}/challenge/${challengeId}/submit`, { completedQuantity });
  }

  getChallengeHistory(): Observable<WorkoutChallengeResponse[]> {
    return this.http.get<WorkoutChallengeResponse[]>(`${this.apiUrl}/challenge/history`);
  }
}
