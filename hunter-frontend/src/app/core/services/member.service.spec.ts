import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { MemberService } from './member.service';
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
  AiRecommendationRequest
} from '../models/member.models';
import { ApiResponse } from '../models/auth.models';

describe('MemberService', () => {
  let service: MemberService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MemberService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(MemberService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should get member profile', () => {
    const mockProfile: MemberProfileResponse = {
      dateOfBirth: '1995-05-15',
      gender: 'FEMALE',
      heightCm: 165,
      weightKg: 60,
      activityLevel: 'MODERATE',
      fitnessGoal: 'WEIGHT_LOSS',
      medicalConditions: 'None',
      assignedTrainerName: 'Rahul Trainer'
    };

    service.getProfile().subscribe((res) => {
      expect(res).toEqual(mockProfile);
    });

    const req = httpTesting.expectOne('/api/member/profile');
    expect(req.request.method).toBe('GET');
    req.flush(mockProfile);
  });

  it('should setup/update member profile', () => {
    const request: MemberProfileSetupRequest = {
      dateOfBirth: '1995-05-15',
      gender: 'FEMALE',
      heightCm: 165,
      weightKg: 60,
      activityLevel: 'MODERATE',
      fitnessGoal: 'WEIGHT_LOSS',
      medicalConditions: 'None'
    };

    const mockResponse: ApiResponse = {
      success: true,
      message: 'Profile saved successfully'
    };

    service.setupProfile(request).subscribe((res) => {
      expect(res.success).toBeTrue();
      expect(res.message).toBe('Profile saved successfully');
    });

    const req = httpTesting.expectOne('/api/member/profile');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(mockResponse);
  });

  it('should calculate BMI', () => {
    const mockBmi: BmiResponse = {
      bmi: 22.04,
      category: 'Normal'
    };

    service.calculateBmi().subscribe((res) => {
      expect(res.category).toBe('Normal');
    });

    const req = httpTesting.expectOne('/api/member/calculators/bmi');
    expect(req.request.method).toBe('GET');
    req.flush(mockBmi);
  });

  it('should calculate body fat percentage', () => {
    const mockBodyFat: BodyFatResponse = {
      bodyFatPercent: 21.5,
      category: 'Fitness',
      formulaUsed: 'Deurenberg formula'
    };

    service.calculateBodyFat().subscribe((res) => {
      expect(res.bodyFatPercent).toBe(21.5);
      expect(res.formulaUsed).toContain('Deurenberg');
    });

    const req = httpTesting.expectOne('/api/member/calculators/body-fat');
    expect(req.request.method).toBe('GET');
    req.flush(mockBodyFat);
  });

  it('should calculate nutrition and calorie targets', () => {
    const mockNutrition: NutritionRequirementResponse = {
      bmr: 1540,
      maintenanceCalories: 2100,
      goalAdjustedCalories: 1800,
      proteinGrams: 120,
      waterIntakeMl: 2500
    };

    service.calculateNutritionRequirements().subscribe((res) => {
      expect(res.goalAdjustedCalories).toBe(1800);
      expect(res.proteinGrams).toBe(120);
    });

    const req = httpTesting.expectOne('/api/member/calculators/nutrition');
    expect(req.request.method).toBe('GET');
    req.flush(mockNutrition);
  });

  it('should get workout plans list', () => {
    const mockPlans: WorkoutPlanResponse[] = [
      {
        workoutPlanId: 1,
        memberId: 5,
        memberName: 'Test Member',
        generatedBy: 'TRAINER',
        goal: 'MUSCLE_GAIN',
        isActive: true,
        createdAt: '2026-08-20',
        exercises: []
      }
    ];

    service.getMyWorkoutPlans().subscribe((res) => {
      expect(res.length).toBe(1);
      expect(res[0].generatedBy).toBe('TRAINER');
    });

    const req = httpTesting.expectOne('/api/member/workout-plans');
    expect(req.request.method).toBe('GET');
    req.flush(mockPlans);
  });

  it('should get diet plans list', () => {
    const mockDiets: DietPlanResponse[] = [
      {
        dietPlanId: 1,
        memberId: 5,
        memberName: 'Test Member',
        generatedBy: 'AI',
        totalCalories: 2000,
        isActive: true,
        createdAt: '2026-08-20',
        meals: []
      }
    ];

    service.getMyDietPlans().subscribe((res) => {
      expect(res.length).toBe(1);
      expect(res[0].totalCalories).toBe(2000);
    });

    const req = httpTesting.expectOne('/api/member/diet-plans');
    expect(req.request.method).toBe('GET');
    req.flush(mockDiets);
  });

  it('should add progress log entry and fetch progress history', () => {
    const logRequest: ProgressLogRequest = {
      logDate: '2026-08-20',
      weightKg: 69.5,
      bodyFatPercent: 18.0,
      notes: 'Morning weigh-in'
    };

    const mockCreatedLog: ProgressLogResponse = {
      progressId: 101,
      logDate: '2026-08-20',
      weightKg: 69.5,
      bodyFatPercent: 18.0,
      bmi: 22.4,
      notes: 'Morning weigh-in'
    };

    service.addProgressLog(logRequest).subscribe((res) => {
      expect(res.progressId).toBe(101);
      expect(res.weightKg).toBe(69.5);
    });

    const postReq = httpTesting.expectOne('/api/member/progress');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual(logRequest);
    postReq.flush(mockCreatedLog);

    service.getMyProgressHistory().subscribe((res) => {
      expect(res.length).toBe(1);
    });

    const getReq = httpTesting.expectOne('/api/member/progress');
    expect(getReq.request.method).toBe('GET');
    getReq.flush([mockCreatedLog]);
  });

  it('should get attendance and payment history', () => {
    const mockAttendance: AttendanceResponse[] = [
      {
        attendanceId: 1,
        sessionDate: '2026-08-20',
        checkIn: '08:00:00',
        checkOut: '09:30:00'
      }
    ];

    const mockPayments: PaymentResponse[] = [
      {
        paymentId: 1,
        planName: 'Gold Annual',
        amount: 15000,
        paymentMethod: 'UPI',
        paymentStatus: 'PAID',
        paidAt: '2026-08-01'
      }
    ];

    service.getMyAttendance().subscribe((res) => {
      expect(res.length).toBe(1);
    });
    const attReq = httpTesting.expectOne('/api/member/attendance');
    expect(attReq.request.method).toBe('GET');
    attReq.flush(mockAttendance);

    service.getMyPayments().subscribe((res) => {
      expect(res.length).toBe(1);
      expect(res[0].amount).toBe(15000);
    });
    const payReq = httpTesting.expectOne('/api/member/payments');
    expect(payReq.request.method).toBe('GET');
    payReq.flush(mockPayments);
  });

  it('should generate AI workout and diet plans', () => {
    const aiReq: AiRecommendationRequest = { algorithm: 'RANDOM_FOREST' };

    const mockWorkout: WorkoutPlanResponse = {
      workoutPlanId: 99,
      memberId: 5,
      memberName: 'Test Member',
      generatedBy: 'AI',
      goal: 'MUSCLE_GAIN',
      isActive: true,
      createdAt: '2026-08-20',
      exercises: []
    };

    const mockDiet: DietPlanResponse = {
      dietPlanId: 88,
      memberId: 5,
      memberName: 'Test Member',
      generatedBy: 'AI',
      totalCalories: 2400,
      isActive: true,
      createdAt: '2026-08-20',
      meals: []
    };

    service.generateAiWorkoutPlan(aiReq).subscribe((res) => {
      expect(res.workoutPlanId).toBe(99);
      expect(res.generatedBy).toBe('AI');
    });
    const aiWorkReq = httpTesting.expectOne('/api/member/ai/workout-plan');
    expect(aiWorkReq.request.method).toBe('POST');
    expect(aiWorkReq.request.body).toEqual(aiReq);
    aiWorkReq.flush(mockWorkout);

    service.generateAiDietPlan(aiReq).subscribe((res) => {
      expect(res.dietPlanId).toBe(88);
      expect(res.totalCalories).toBe(2400);
    });
    const aiDietReq = httpTesting.expectOne('/api/member/ai/diet-plan');
    expect(aiDietReq.request.method).toBe('POST');
    expect(aiDietReq.request.body).toEqual(aiReq);
    aiDietReq.flush(mockDiet);
  });

  it('should query Gemini AI assistant search endpoint', () => {
    const queryReq = { query: 'Optimal daily protein intake' };
    const mockAiResponse = {
      query: 'Optimal daily protein intake',
      response: 'Target 1.6 to 2.2g per kg of body mass.',
      provider: 'GymAI Fitness Intelligence Engine',
      keyTopics: ['Nutrition', 'Protein'],
      timestamp: '2026-08-24T12:00:00'
    };

    service.askAiAssistant(queryReq).subscribe((res) => {
      expect(res.query).toBe('Optimal daily protein intake');
      expect(res.response).toContain('1.6 to 2.2g');
      expect(res.keyTopics).toContain('Nutrition');
    });

    const req = httpTesting.expectOne('/api/member/ai/assistant');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(queryReq);
    req.flush(mockAiResponse);
  });
});
