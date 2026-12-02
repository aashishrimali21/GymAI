import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { TrainerDashboardComponent } from './trainer-dashboard.component';
import { TrainerService } from '../../../core/services/trainer.service';
import { AuthService } from '../../../core/services/auth.service';
import { MemberSummaryResponse, TrainerDashboardStatsResponse, MemberTodayActivityResponse } from '../../../core/models/trainer.models';
import { User } from '../../../core/models/auth.models';
import { WorkoutPlanResponse, DietPlanResponse, ProgressLogResponse, AttendanceResponse } from '../../../core/models/member.models';

describe('TrainerDashboardComponent', () => {
  let component: TrainerDashboardComponent;
  let fixture: ComponentFixture<TrainerDashboardComponent>;
  let trainerServiceSpy: jasmine.SpyObj<TrainerService>;
  let authServiceStub: Partial<AuthService>;

  const mockTrainer: User = {
    id: 2,
    fullName: 'Rahul Trainer',
    email: 'rahul.trainer@gymai.com',
    role: 'TRAINER',
    isActive: true,
    isEmailVerified: true
  };

  const mockMember: MemberSummaryResponse = {
    userId: 10,
    fullName: 'Priya Sharma',
    email: 'priya.sharma@gymai.com',
    phone: '9876543210',
    isActive: true,
    fitnessGoal: 'WEIGHT_LOSS',
    assignedAiModel: 'RULE_BASED',
    isPresentToday: true
  };

  const mockStats: TrainerDashboardStatsResponse = {
    totalAssignedMembers: 1,
    presentToday: 1,
    absentToday: 0,
    membersShowingProgress: 1,
    membersNeedingAttention: 0
  };

  const mockTodayActivity: MemberTodayActivityResponse = {
    memberId: 10,
    memberName: 'Priya Sharma',
    sessionDate: '2026-08-29',
    attendance: {
      attendanceId: 1,
      memberId: 10,
      memberName: 'Priya Sharma',
      sessionDate: '2026-08-29',
      checkIn: '08:00:00',
      status: 'PRESENT',
      isPresent: true
    },
    todayProgressLog: {
      progressId: 1,
      logDate: '2026-08-29',
      weightKg: 65.0,
      bmi: 22.5
    },
    activeWorkoutPlanGoal: 'Weight Loss Plan',
    assignedWorkoutToday: [
      { dayOfWeek: 'MON', exerciseName: 'Bodyweight Squats', sets: 3, reps: 15 }
    ],
    todayChallenge: {
      id: 1,
      challengeDate: '2026-08-29',
      title: '20 Bodyweight Squats',
      exerciseName: 'Bodyweight Squats',
      category: 'Lower Body',
      difficulty: 'EASY',
      targetValue: 20,
      unit: 'REPS',
      currentProgress: 20,
      status: 'COMPLETED',
      xpReward: 25
    },
    totalChallengesCompleted: 5,
    attendancePercentage: 90.0,
    attendanceStreak: 4,
    trainerNotes: 'Consistent form improvements.'
  };

  beforeEach(async () => {
    trainerServiceSpy = jasmine.createSpyObj('TrainerService', [
      'setupProfile',
      'getTrainerStats',
      'getAssignedMembers',
      'getMemberTodayActivity',
      'updateTrainerNotes',
      'assignAiModelToMember',
      'createWorkoutPlan',
      'getWorkoutPlansForMember',
      'createDietPlan',
      'getDietPlansForMember',
      'getMemberProgress',
      'markAttendance',
      'getMemberAttendance',
      'getAssignedChallengeResults'
    ]);

    authServiceStub = {
      currentUser: signal<User | null>(mockTrainer)
    };

    trainerServiceSpy.getTrainerStats.and.returnValue(of(mockStats));
    trainerServiceSpy.getAssignedMembers.and.returnValue(of([mockMember]));
    trainerServiceSpy.getMemberTodayActivity.and.returnValue(of(mockTodayActivity));
    trainerServiceSpy.getWorkoutPlansForMember.and.returnValue(of([]));
    trainerServiceSpy.getDietPlansForMember.and.returnValue(of([]));
    trainerServiceSpy.getMemberProgress.and.returnValue(of([]));
    trainerServiceSpy.getMemberAttendance.and.returnValue(of([]));
    trainerServiceSpy.getAssignedChallengeResults.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [TrainerDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: TrainerService, useValue: trainerServiceSpy },
        { provide: AuthService, useValue: authServiceStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TrainerDashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create trainer dashboard and load stats + assigned members on init', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.currentUser()?.fullName).toBe('Rahul Trainer');
    expect(component.userInitials).toBe('RT');
    expect(trainerServiceSpy.getTrainerStats).toHaveBeenCalled();
    expect(trainerServiceSpy.getAssignedMembers).toHaveBeenCalled();
    expect(component.members().length).toBe(1);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Priya Sharma');
    expect(compiled.textContent).toContain('WEIGHT_LOSS');
  });

  it('should toggle and save trainer profile', () => {
    fixture.detectChanges();

    trainerServiceSpy.setupProfile.and.returnValue(
      of({ success: true, message: 'Profile saved successfully!' })
    );

    component.toggleProfileForm();
    expect(component.showProfileForm()).toBeTrue();

    component.profileForm.patchValue({
      specialization: 'Functional Training',
      experienceYears: 7,
      bio: 'Expert coach'
    });

    component.saveTrainerProfile();

    expect(trainerServiceSpy.setupProfile).toHaveBeenCalledWith({
      specialization: 'Functional Training',
      experienceYears: 7,
      bio: 'Expert coach'
    });
    expect(component.profileSuccessMessage()).toBe('Profile saved successfully!');
  });

  it('should select member, open workspace, and fetch today activity and history', () => {
    const mockWorkouts: WorkoutPlanResponse[] = [
      {
        workoutPlanId: 1,
        memberId: 10,
        memberName: 'Priya Sharma',
        generatedBy: 'TRAINER',
        goal: 'Hypertrophy',
        isActive: true,
        createdAt: '2026-08-20',
        exercises: []
      }
    ];

    trainerServiceSpy.getWorkoutPlansForMember.and.returnValue(of(mockWorkouts));

    fixture.detectChanges();

    component.selectMember(mockMember);

    expect(component.selectedMember()?.userId).toBe(10);
    expect(trainerServiceSpy.getMemberTodayActivity).toHaveBeenCalledWith(10);
    expect(trainerServiceSpy.getWorkoutPlansForMember).toHaveBeenCalledWith(10);
    expect(trainerServiceSpy.getDietPlansForMember).toHaveBeenCalledWith(10);
    expect(trainerServiceSpy.getMemberProgress).toHaveBeenCalledWith(10);
    expect(trainerServiceSpy.getMemberAttendance).toHaveBeenCalledWith(10);

    expect(component.memberWorkouts().length).toBe(1);
    expect(component.todayActivity()?.attendancePercentage).toBe(90.0);
  });

  it('should save private trainer notes', () => {
    fixture.detectChanges();
    component.selectMember(mockMember);

    trainerServiceSpy.updateTrainerNotes.and.returnValue(
      of({ success: true, message: 'Trainer notes saved successfully!' })
    );

    component.trainerNotesInput = 'Excellent squat depth and form.';
    component.saveTrainerNotes();

    expect(trainerServiceSpy.updateTrainerNotes).toHaveBeenCalledWith(10, 'Excellent squat depth and form.');
    expect(component.workspaceSuccessMessage()).toContain('Trainer notes saved');
  });

  it('should submit custom workout plan for selected member', () => {
    fixture.detectChanges();
    component.selectMember(mockMember);

    const createdPlan: WorkoutPlanResponse = {
      workoutPlanId: 100,
      memberId: 10,
      memberName: 'Priya Sharma',
      generatedBy: 'TRAINER',
      goal: 'Chest & Back Split',
      isActive: true,
      createdAt: '2026-08-20',
      exercises: []
    };

    trainerServiceSpy.createWorkoutPlan.and.returnValue(of(createdPlan));

    component.workoutForm.patchValue({
      goal: 'Chest & Back Split'
    });
    component.workoutExercises.at(0).patchValue({
      dayOfWeek: 'MON',
      exerciseName: 'Bench Press',
      sets: 4,
      reps: 8
    });

    component.submitWorkoutPlan();

    expect(trainerServiceSpy.createWorkoutPlan).toHaveBeenCalledWith({
      memberId: 10,
      goal: 'Chest & Back Split',
      exercises: [
        { dayOfWeek: 'MON', exerciseName: 'Bench Press', sets: 4, reps: 8, durationMinutes: undefined, notes: undefined }
      ]
    });
    expect(component.workspaceSuccessMessage()).toContain('Workout plan created');
  });

  it('should submit custom diet plan for selected member', () => {
    fixture.detectChanges();
    component.selectMember(mockMember);

    const createdDiet: DietPlanResponse = {
      dietPlanId: 200,
      memberId: 10,
      memberName: 'Priya Sharma',
      generatedBy: 'TRAINER',
      totalCalories: 2200,
      isActive: true,
      createdAt: '2026-08-20',
      meals: []
    };

    trainerServiceSpy.createDietPlan.and.returnValue(of(createdDiet));

    component.dietForm.patchValue({
      totalCalories: 2200,
      totalProteinG: 140,
      waterIntakeMl: 3000
    });
    component.dietMeals.at(0).patchValue({
      mealType: 'BREAKFAST',
      foodItem: 'Protein Shake & Banana',
      calories: 350
    });

    component.submitDietPlan();

    expect(trainerServiceSpy.createDietPlan).toHaveBeenCalledWith({
      memberId: 10,
      totalCalories: 2200,
      totalProteinG: 140,
      waterIntakeMl: 3000,
      meals: [
        { mealType: 'BREAKFAST', foodItem: 'Protein Shake & Banana', calories: 350, proteinG: undefined, carbsG: undefined, fatsG: undefined }
      ]
    });
    expect(component.workspaceSuccessMessage()).toContain('Diet plan created');
  });

  it('should submit attendance for selected member', () => {
    fixture.detectChanges();
    component.selectMember(mockMember);

    const markedAtt: AttendanceResponse = {
      attendanceId: 5,
      memberId: 10,
      memberName: 'Priya Sharma',
      sessionDate: '2026-08-20',
      checkIn: '08:00:00',
      checkOut: '09:30:00',
      status: 'PRESENT',
      isPresent: true
    };

    trainerServiceSpy.markAttendance.and.returnValue(of(markedAtt));

    component.attendanceForm.patchValue({
      sessionDate: '2026-08-20',
      status: 'PRESENT',
      checkIn: '08:00',
      checkOut: '09:30'
    });

    component.submitAttendance();

    expect(trainerServiceSpy.markAttendance).toHaveBeenCalledWith({
      memberId: 10,
      sessionDate: '2026-08-20',
      status: 'PRESENT',
      checkIn: '08:00:00',
      checkOut: '09:30:00'
    });
    expect(component.workspaceSuccessMessage()).toContain('Attendance session logged');
  });

  it('should handle roster loading error', () => {
    trainerServiceSpy.getAssignedMembers.and.returnValue(
      throwError(() => ({ error: { message: 'Failed to fetch members' } }))
    );

    component.loadDashboardData();

    expect(component.errorMessage()).toBe('Failed to fetch members');
    expect(component.isLoading()).toBeFalse();
  });
});
