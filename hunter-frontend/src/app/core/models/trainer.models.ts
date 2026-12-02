import { ProgressLogResponse, AttendanceResponse, WorkoutChallengeResponse } from './member.models';

export interface MemberSummaryResponse {
  userId?: number;
  id?: number;
  fullName: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  isActive: boolean;
  isEmailVerified?: boolean;
  isProfileComplete?: boolean;
  fitnessGoal?: string;
  assignedTrainerName?: string;
  membershipPlanName?: string;
  membershipStatus?: string;
  heightCm?: number;
  weightKg?: number;
  assignedAiModel?: string;
  dietaryPreference?: string;
  trainerNotes?: string;
  isPresentToday?: boolean;
}

export interface TrainerProfileSetupRequest {
  specialization?: string;
  experienceYears?: number;
  yearsOfExperience?: number;
  bio?: string;
}

export interface WorkoutExerciseRequest {
  dayOfWeek: string;
  exerciseName: string;
  sets?: number;
  reps?: number;
  durationMinutes?: number;
  notes?: string;
}

export interface WorkoutPlanRequest {
  memberId: number;
  goal: string;
  exercises: WorkoutExerciseRequest[];
}

export interface DietMealRequest {
  mealType: string;
  foodItem: string;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatsG?: number;
}

export interface DietPlanRequest {
  memberId: number;
  totalCalories?: number;
  totalProteinG?: number;
  waterIntakeMl?: number;
  meals: DietMealRequest[];
}

export interface AttendanceMarkRequest {
  memberId: number;
  sessionDate: string;
  checkIn?: string;
  checkOut?: string;
  status?: string;
}

export interface TrainerDashboardStatsResponse {
  totalAssignedMembers: number;
  presentToday: number;
  absentToday: number;
  membersShowingProgress: number;
  membersNeedingAttention: number;
}

export interface MemberTodayActivityResponse {
  memberId: number;
  memberName: string;
  sessionDate: string;
  attendance?: AttendanceResponse | null;
  todayProgressLog?: ProgressLogResponse | null;
  activeWorkoutPlanGoal?: string;
  assignedWorkoutToday: WorkoutExerciseRequest[];
  todayChallenge?: WorkoutChallengeResponse | null;
  totalChallengesCompleted: number;
  attendancePercentage: number;
  attendanceStreak: number;
  trainerNotes?: string;
}

export interface TrainerNotesRequest {
  notes: string;
}
