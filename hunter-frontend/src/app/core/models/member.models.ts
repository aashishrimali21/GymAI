export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type ActivityLevel =
  | 'SEDENTARY'
  | 'LIGHT'
  | 'MODERATE'
  | 'ACTIVE'
  | 'VERY_ACTIVE';

export type FitnessGoal =
  | 'WEIGHT_LOSS'
  | 'WEIGHT_GAIN'
  | 'MUSCLE_GAIN'
  | 'MAINTENANCE'
  | 'ENDURANCE';

export type DietaryPreference =
  | 'VEGETARIAN'
  | 'NON_VEGETARIAN'
  | 'VEGAN'
  | 'EGGETARIAN';

export interface MemberProfileResponse {
  dateOfBirth?: string;
  gender?: Gender;
  heightCm?: number;
  weightKg?: number;
  activityLevel?: ActivityLevel;
  fitnessGoal?: FitnessGoal;
  medicalConditions?: string;
  assignedTrainerName?: string;
  dietaryPreference?: DietaryPreference;
  aiAssistantName?: string;
  assignedAiModel?: string;
}

export interface MemberProfileSetupRequest {
  dateOfBirth: string;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  medicalConditions?: string;
  dietaryPreference?: DietaryPreference;
  aiAssistantName?: string;
}

export interface BmiResponse {
  bmi: number;
  category: string;
}

export interface BodyFatResponse {
  bodyFatPercent: number;
  category: string;
  formulaUsed: string;
}

export interface NutritionRequirementResponse {
  bmr: number;
  maintenanceCalories: number;
  goalAdjustedCalories: number;
  proteinGrams: number;
  waterIntakeMl: number;
}

export interface WorkoutExercise {
  dayOfWeek: string;
  exerciseName: string;
  sets?: number;
  reps?: number;
  durationMinutes?: number;
  notes?: string;
}

export interface WorkoutPlanResponse {
  workoutPlanId: number;
  memberId: number;
  memberName: string;
  generatedBy: string;
  goal: string;
  isActive: boolean;
  createdAt: string;
  exercises: WorkoutExercise[];
}

export interface DietMeal {
  mealType: string;
  foodItem: string;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatsG?: number;
}

export interface DietPlanResponse {
  dietPlanId: number;
  memberId: number;
  memberName: string;
  generatedBy: string;
  totalCalories?: number;
  totalProteinG?: number;
  waterIntakeMl?: number;
  isActive: boolean;
  createdAt: string;
  meals: DietMeal[];
}

export interface ProgressLogRequest {
  logDate: string;
  weightKg: number;
  bodyFatPercent?: number;
  photoUrl?: string;
  notes?: string;
}

export interface ProgressLogResponse {
  progressId?: number;
  id?: number;
  logDate: string;
  weightKg: number;
  bodyFatPercent?: number;
  bodyFatPercentage?: number;
  bmi?: number;
  photoUrl?: string;
  notes?: string;
}

export interface AttendanceResponse {
  attendanceId?: number;
  id?: number;
  memberId?: number;
  memberName?: string;
  sessionDate?: string;
  attendanceDate?: string;
  checkIn?: string;
  checkOut?: string;
  checkInTime?: string;
  checkOutTime?: string;
  status?: string;
  isPresent?: boolean;
  markedByTrainerName?: string;
}

export interface PaymentResponse {
  paymentId?: number;
  id?: number;
  planName?: string;
  amount: number;
  paymentMethod: string;
  paymentStatus: string;
  status?: string;
  transactionRef?: string;
  transactionId?: string;
  paidAt?: string;
  paymentDate?: string;
}

export interface AiRecommendationRequest {
  algorithm: 'RULE_BASED' | 'DECISION_TREE' | 'RANDOM_FOREST';
}

export interface AiAssistantQueryRequest {
  query: string;
  language?: string;
}

export interface AiAssistantQueryResponse {
  query: string;
  response: string;
  provider?: string;
  keyTopics?: string[];
  timestamp?: string;
  language?: string;
  imageUrl?: string;
  imageTitle?: string;
  imageType?: string;
}

export interface AiChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  provider?: string;
  keyTopics?: string[];
  timestamp: string;
  language?: string;
  imageUrl?: string;
  imageTitle?: string;
  imageType?: string;
  isPlayingAudio?: boolean;
}

export type ChallengeStatus = 'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'PARTIALLY_COMPLETED' | 'NOT_COMPLETED' | 'EXPIRED';
export type ChallengeDifficulty = 'EASY' | 'NORMAL' | 'HARD';
export type ChallengeUnit = 'REPS' | 'SECONDS';

export interface WorkoutChallengeResponse {
  id: number;
  challengeDate: string;
  title: string;
  exerciseName: string;
  category: string;
  difficulty: ChallengeDifficulty;
  targetValue: number;
  unit: ChallengeUnit;
  currentProgress: number;
  xpReward: number;
  status: ChallengeStatus;
  safetyTip?: string;
  acceptedAt?: string;
  completedAt?: string;
  totalUserXp?: number;
  completedChallengesCount?: number;
  completedQuantity?: number;
  targetQuantity?: number;
  completionPercentage?: number;
  memberId?: number;
  memberName?: string;
  trainerName?: string;
  submittedAt?: string;
}

export interface WorkoutChallengeProgressRequest {
  progress: number;
}

export interface WorkoutChallengeSubmitRequest {
  completedQuantity: number;
}


