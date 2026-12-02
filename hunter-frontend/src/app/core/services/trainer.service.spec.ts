import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TrainerService } from './trainer.service';
import {
  TrainerProfileSetupRequest,
  MemberSummaryResponse,
  WorkoutPlanRequest,
  DietPlanRequest,
  AttendanceMarkRequest
} from '../models/trainer.models';
import {
  WorkoutPlanResponse,
  DietPlanResponse,
  ProgressLogResponse,
  AttendanceResponse
} from '../models/member.models';
import { ApiResponse } from '../models/auth.models';

describe('TrainerService', () => {
  let service: TrainerService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        TrainerService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(TrainerService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should setup/update trainer profile', () => {
    const reqBody: TrainerProfileSetupRequest = {
      specialization: 'Strength Training',
      experienceYears: 6,
      bio: 'Certified strength coach'
    };
    const mockRes: ApiResponse = {
      success: true,
      message: 'Trainer profile saved successfully'
    };

    service.setupProfile(reqBody).subscribe((res) => {
      expect(res.success).toBeTrue();
    });

    const req = httpTesting.expectOne('/api/trainer/profile');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(reqBody);
    req.flush(mockRes);
  });

  it('should get assigned members list', () => {
    const mockMembers: MemberSummaryResponse[] = [
      {
        userId: 10,
        fullName: 'Priya Sharma',
        email: 'priya.sharma@gymai.com',
        isActive: true,
        fitnessGoal: 'WEIGHT_LOSS'
      }
    ];

    service.getAssignedMembers().subscribe((res) => {
      expect(res.length).toBe(1);
      expect(res[0].fullName).toBe('Priya Sharma');
    });

    const req = httpTesting.expectOne('/api/trainer/members');
    expect(req.request.method).toBe('GET');
    req.flush(mockMembers);
  });

  it('should create workout plan and get member workout history', () => {
    const planReq: WorkoutPlanRequest = {
      memberId: 10,
      goal: 'Strength Phase 1',
      exercises: [
        { dayOfWeek: 'MON', exerciseName: 'Deadlift', sets: 4, reps: 6 }
      ]
    };
    const mockPlanRes: WorkoutPlanResponse = {
      workoutPlanId: 50,
      memberId: 10,
      memberName: 'Priya Sharma',
      generatedBy: 'TRAINER',
      goal: 'Strength Phase 1',
      isActive: true,
      createdAt: '2026-08-20',
      exercises: []
    };

    service.createWorkoutPlan(planReq).subscribe((res) => {
      expect(res.workoutPlanId).toBe(50);
      expect(res.generatedBy).toBe('TRAINER');
    });
    const postReq = httpTesting.expectOne('/api/trainer/workout-plans');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual(planReq);
    postReq.flush(mockPlanRes);

    service.getWorkoutPlansForMember(10).subscribe((res) => {
      expect(res.length).toBe(1);
    });
    const getReq = httpTesting.expectOne('/api/trainer/workout-plans/member/10');
    expect(getReq.request.method).toBe('GET');
    getReq.flush([mockPlanRes]);
  });

  it('should create diet plan and get member diet history', () => {
    const dietReq: DietPlanRequest = {
      memberId: 10,
      totalCalories: 2100,
      totalProteinG: 140,
      waterIntakeMl: 3000,
      meals: [
        { mealType: 'BREAKFAST', foodItem: 'Eggs & Oats', calories: 500 }
      ]
    };
    const mockDietRes: DietPlanResponse = {
      dietPlanId: 60,
      memberId: 10,
      memberName: 'Priya Sharma',
      generatedBy: 'TRAINER',
      totalCalories: 2100,
      isActive: true,
      createdAt: '2026-08-20',
      meals: []
    };

    service.createDietPlan(dietReq).subscribe((res) => {
      expect(res.dietPlanId).toBe(60);
    });
    const postReq = httpTesting.expectOne('/api/trainer/diet-plans');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual(dietReq);
    postReq.flush(mockDietRes);

    service.getDietPlansForMember(10).subscribe((res) => {
      expect(res.length).toBe(1);
    });
    const getReq = httpTesting.expectOne('/api/trainer/diet-plans/member/10');
    expect(getReq.request.method).toBe('GET');
    getReq.flush([mockDietRes]);
  });

  it('should get member progress history', () => {
    const mockProgress: ProgressLogResponse[] = [
      { progressId: 1, logDate: '2026-08-20', weightKg: 62.0, bodyFatPercent: 20.5 }
    ];

    service.getMemberProgress(10).subscribe((res) => {
      expect(res.length).toBe(1);
      expect(res[0].weightKg).toBe(62.0);
    });

    const req = httpTesting.expectOne('/api/trainer/members/10/progress');
    expect(req.request.method).toBe('GET');
    req.flush(mockProgress);
  });

  it('should mark attendance and get member attendance history', () => {
    const attReq: AttendanceMarkRequest = {
      memberId: 10,
      sessionDate: '2026-08-20',
      checkIn: '07:30:00',
      checkOut: '09:00:00'
    };
    const mockAttRes: AttendanceResponse = {
      attendanceId: 25,
      memberId: 10,
      memberName: 'Priya Sharma',
      sessionDate: '2026-08-20',
      checkIn: '07:30:00',
      checkOut: '09:00:00'
    };

    service.markAttendance(attReq).subscribe((res) => {
      expect(res.attendanceId).toBe(25);
    });
    const postReq = httpTesting.expectOne('/api/trainer/attendance');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual(attReq);
    postReq.flush(mockAttRes);

    service.getMemberAttendance(10).subscribe((res) => {
      expect(res.length).toBe(1);
    });
    const getReq = httpTesting.expectOne('/api/trainer/attendance/member/10');
    expect(getReq.request.method).toBe('GET');
    getReq.flush([mockAttRes]);
  });
});
