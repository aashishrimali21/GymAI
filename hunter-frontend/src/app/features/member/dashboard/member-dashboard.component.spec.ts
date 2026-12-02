import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { MemberDashboardComponent } from './member-dashboard.component';
import { MemberService } from '../../../core/services/member.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  MemberProfileResponse,
  BmiResponse,
  BodyFatResponse,
  NutritionRequirementResponse,
  WorkoutPlanResponse,
  DietPlanResponse,
  ProgressLogResponse,
  AttendanceResponse,
  PaymentResponse,
  WorkoutChallengeResponse
} from '../../../core/models/member.models';
import { User } from '../../../core/models/auth.models';

describe('MemberDashboardComponent', () => {
  let component: MemberDashboardComponent;
  let fixture: ComponentFixture<MemberDashboardComponent>;
  let memberServiceSpy: jasmine.SpyObj<MemberService>;
  let authServiceStub: Partial<AuthService>;

  const mockUser: User = {
    id: 10,
    fullName: 'Priya Sharma',
    email: 'priya.sharma@gymai.com',
    role: 'MEMBER',
    isActive: true,
    isEmailVerified: true
  };

  const isProfileCompleteSignal = signal<boolean>(false);

  beforeEach(async () => {
    isProfileCompleteSignal.set(false);

    memberServiceSpy = jasmine.createSpyObj('MemberService', [
      'getProfile',
      'getBmi',
      'getBodyFat',
      'getNutritionRequirements',
      'getMyWorkoutPlans',
      'getMyDietPlans',
      'getMyProgressHistory',
      'addProgressLog',
      'getMyAttendance',
      'getMyPayments',
      'generateAiWorkout',
      'generateAiDiet',
      'askAiAssistant',
      'getTodayChallenge',
      'acceptChallenge',
      'updateChallengeProgress',
      'completeChallenge',
      'submitChallengeResult',
      'getChallengeHistory'
    ]);

    authServiceStub = {
      currentUser: signal<User | null>(mockUser),
      isProfileComplete: isProfileCompleteSignal,
      setProfileComplete: jasmine.createSpy('setProfileComplete').and.callFake((val: boolean) => {
        isProfileCompleteSignal.set(val);
      })
    };

    const mockChallenge: WorkoutChallengeResponse = {
      id: 1,
      challengeDate: '2026-08-25',
      title: '20 Push-Ups',
      exerciseName: 'Push-Ups',
      category: 'Upper Body Power',
      difficulty: 'NORMAL',
      targetValue: 20,
      unit: 'REPS',
      currentProgress: 0,
      xpReward: 50,
      status: 'PENDING',
      safetyTip: 'Keep your spine straight.',
      totalUserXp: 0,
      completedChallengesCount: 0
    };

    // Default mock returns incomplete profile and empty lists
    memberServiceSpy.getProfile.and.returnValue(of({} as MemberProfileResponse));
    memberServiceSpy.getMyWorkoutPlans.and.returnValue(of([]));
    memberServiceSpy.getMyDietPlans.and.returnValue(of([]));
    memberServiceSpy.getMyProgressHistory.and.returnValue(of([]));
    memberServiceSpy.getMyAttendance.and.returnValue(of([]));
    memberServiceSpy.getMyPayments.and.returnValue(of([]));
    memberServiceSpy.getTodayChallenge.and.returnValue(of(mockChallenge));

    await TestBed.configureTestingModule({
      imports: [MemberDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: MemberService, useValue: memberServiceSpy },
        { provide: AuthService, useValue: authServiceStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MemberDashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create dashboard and render member identity', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(component.currentUser?.fullName).toBe('Priya Sharma');
    expect(component.userInitials).toBe('PS');
  });

  it('should display incomplete profile warning callout when profile has no metrics', () => {
    fixture.detectChanges();

    expect(component.isProfileComplete()).toBeFalse();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.incomplete-callout')).toBeTruthy();
    expect(compiled.textContent).toContain('Fitness Profile Incomplete');
  });

  it('should load calculators, plans, progress, and history when profile is complete', () => {
    const completeProfile: MemberProfileResponse = {
      dateOfBirth: '1995-04-12',
      gender: 'FEMALE',
      heightCm: 165.0,
      weightKg: 60.0,
      activityLevel: 'MODERATE',
      fitnessGoal: 'WEIGHT_LOSS',
      assignedTrainerName: 'Rahul Trainer'
    };

    const mockBmi: BmiResponse = { bmi: 22.04, category: 'Normal' };
    const mockBf: BodyFatResponse = { bodyFatPercent: 21.5, category: 'Fit', formulaUsed: 'Deurenberg' };
    const mockNutr: NutritionRequirementResponse = {
      bmr: 1380,
      maintenanceCalories: 1900,
      goalAdjustedCalories: 1500,
      proteinGrams: 120,
      waterIntakeMl: 2500
    };

    const mockProgress: ProgressLogResponse[] = [
      { progressId: 1, logDate: '2026-08-20', weightKg: 60.0, bodyFatPercent: 21.5, notes: 'Baseline' }
    ];

    const mockAttendance: AttendanceResponse[] = [
      { attendanceId: 1, sessionDate: '2026-08-20', checkIn: '08:00:00', checkOut: '09:00:00' }
    ];

    const mockPayments: PaymentResponse[] = [
      { paymentId: 1, planName: 'Monthly Pass', amount: 2000, paymentMethod: 'CARD', paymentStatus: 'PAID' }
    ];

    memberServiceSpy.getProfile.and.returnValue(of(completeProfile));
    memberServiceSpy.getBmi.and.returnValue(of(mockBmi));
    memberServiceSpy.getBodyFat.and.returnValue(of(mockBf));
    memberServiceSpy.getNutritionRequirements.and.returnValue(of(mockNutr));
    memberServiceSpy.getMyProgressHistory.and.returnValue(of(mockProgress));
    memberServiceSpy.getMyAttendance.and.returnValue(of(mockAttendance));
    memberServiceSpy.getMyPayments.and.returnValue(of(mockPayments));

    fixture.detectChanges();

    expect(component.isProfileComplete()).toBeTrue();
    expect(memberServiceSpy.getBmi).toHaveBeenCalled();
    expect(memberServiceSpy.getBodyFat).toHaveBeenCalled();
    expect(memberServiceSpy.getNutritionRequirements).toHaveBeenCalled();
    expect(memberServiceSpy.getMyProgressHistory).toHaveBeenCalled();
    expect(memberServiceSpy.getMyAttendance).toHaveBeenCalled();
    expect(memberServiceSpy.getMyPayments).toHaveBeenCalled();

    expect(component.bmi()?.bmi).toBe(22.04);
    expect(component.bodyFat()?.bodyFatPercent).toBe(21.5);
    expect(component.nutrition()?.goalAdjustedCalories).toBe(1500);
    expect(component.progressLogs().length).toBe(1);
    expect(component.attendanceLogs().length).toBe(1);
    expect(component.paymentLogs().length).toBe(1);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.incomplete-callout')).toBeFalsy();
    expect(compiled.textContent).toContain('22.04');
    expect(compiled.textContent).toContain('21.5%');
    expect(compiled.textContent).toContain('1500 kcal');
    expect(compiled.textContent).toContain('Monthly Pass');
  });

  it('should submit progress log and refresh progress history', () => {
    fixture.detectChanges();

    const createdLog: ProgressLogResponse = {
      progressId: 5,
      logDate: '2026-08-20',
      weightKg: 68.5,
      notes: 'New PR on bench press'
    };

    memberServiceSpy.addProgressLog.and.returnValue(of(createdLog));
    memberServiceSpy.getMyProgressHistory.and.returnValue(of([createdLog]));

    component.progressForm.patchValue({
      logDate: '2026-08-20',
      weightKg: 68.5,
      bodyFatPercent: 18.0,
      notes: 'New PR on bench press'
    });

    component.submitProgressLog();

    expect(memberServiceSpy.addProgressLog).toHaveBeenCalledWith({
      logDate: '2026-08-20',
      weightKg: 68.5,
      bodyFatPercent: 18.0,
      notes: 'New PR on bench press'
    });
    expect(component.progressSuccessMessage()).toContain('Progress entry recorded');
  });

  it('should display empty state message when no workout or diet plans exist', () => {
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('No Workout Plans Assigned');
    expect(compiled.textContent).toContain('No Diet Plans Assigned');
  });

  it('should render workout and diet plan details when present', () => {
    const mockWorkouts: WorkoutPlanResponse[] = [
      {
        workoutPlanId: 1,
        memberId: 10,
        memberName: 'Priya Sharma',
        generatedBy: 'AI',
        goal: 'WEIGHT_LOSS',
        isActive: true,
        createdAt: '2026-08-20T10:00:00',
        exercises: [
          { dayOfWeek: 'MON', exerciseName: 'Treadmill Interval Run', durationMinutes: 30 }
        ]
      }
    ];

    const mockDiets: DietPlanResponse[] = [
      {
        dietPlanId: 1,
        memberId: 10,
        memberName: 'Priya Sharma',
        generatedBy: 'TRAINER',
        totalCalories: 1600,
        totalProteinG: 120,
        waterIntakeMl: 2500,
        isActive: true,
        createdAt: '2026-08-20T10:00:00',
        meals: [
          { mealType: 'BREAKFAST', foodItem: 'Oatmeal & Boiled Eggs', calories: 400 }
        ]
      }
    ];

    memberServiceSpy.getMyWorkoutPlans.and.returnValue(of(mockWorkouts));
    memberServiceSpy.getMyDietPlans.and.returnValue(of(mockDiets));

    fixture.detectChanges();

    expect(component.workoutPlans().length).toBe(1);
    expect(component.dietPlans().length).toBe(1);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Treadmill Interval Run');
    expect(compiled.textContent).toContain('Oatmeal & Boiled Eggs');
  });

  it('should trigger AI workout generation and update plans list', () => {
    isProfileCompleteSignal.set(true);
    const newAiWorkout: WorkoutPlanResponse = {
      workoutPlanId: 2,
      memberId: 10,
      memberName: 'Priya Sharma',
      generatedBy: 'AI',
      goal: 'WEIGHT_LOSS',
      isActive: true,
      createdAt: '2026-08-20T10:00:00',
      exercises: []
    };

    memberServiceSpy.generateAiWorkout.and.returnValue(of(newAiWorkout));
    component.selectedAlgorithm = 'RANDOM_FOREST';

    component.generateAiWorkout();

    expect(memberServiceSpy.generateAiWorkout).toHaveBeenCalled();
    expect(component.aiSuccessMessage()).toContain('AI Workout routine generated');
  });

  it('should prevent duplicate workout generation requests when already generating', () => {
    isProfileCompleteSignal.set(true);
    const newAiWorkout: WorkoutPlanResponse = {
      workoutPlanId: 2,
      memberId: 10,
      memberName: 'Priya Sharma',
      generatedBy: 'AI',
      goal: 'WEIGHT_LOSS',
      isActive: true,
      createdAt: '2026-08-20T10:00:00',
      exercises: []
    };

    memberServiceSpy.generateAiWorkout.and.returnValue(of(newAiWorkout));
    component.isAiGeneratingWorkout.set(true);

    component.generateAiWorkout();

    // Because it was already generating, no new API call should be dispatched
    expect(memberServiceSpy.generateAiWorkout).not.toHaveBeenCalled();
  });

  it('should display only the single current active workout and diet plan in template', () => {
    const mockWorkouts: WorkoutPlanResponse[] = [
      {
        workoutPlanId: 2,
        memberId: 10,
        memberName: 'Priya Sharma',
        generatedBy: 'AI',
        goal: 'MUSCLE_GAIN',
        isActive: true,
        createdAt: '2026-08-22T10:00:00',
        exercises: [{ dayOfWeek: 'MON', exerciseName: 'New Active Barbell Squat', sets: 4, reps: 8 }]
      },
      {
        workoutPlanId: 1,
        memberId: 10,
        memberName: 'Priya Sharma',
        generatedBy: 'AI',
        goal: 'WEIGHT_LOSS',
        isActive: false,
        createdAt: '2026-08-20T10:00:00',
        exercises: [{ dayOfWeek: 'MON', exerciseName: 'Old Archived Treadmill Run', durationMinutes: 30 }]
      }
    ];

    memberServiceSpy.getMyWorkoutPlans.and.returnValue(of(mockWorkouts));
    memberServiceSpy.getMyDietPlans.and.returnValue(of([]));

    component.loadPlans();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('New Active Barbell Squat');
    // Old archived plan should not be rendered in the current plan list
    expect(compiled.textContent).not.toContain('Old Archived Treadmill Run');
    expect(component.currentWorkoutPlan()?.workoutPlanId).toBe(2);
  });

  it('should handle AI generation error gracefully with error banner', () => {
    isProfileCompleteSignal.set(true);
    memberServiceSpy.generateAiWorkout.and.returnValue(
      throwError(() => ({ error: { message: 'AI microservice unavailable' } }))
    );

    component.generateAiWorkout();

    expect(component.aiErrorMessage()).toBe('AI microservice unavailable');
    expect(component.isAiGenerating()).toBeFalse();
    expect(component.isAiGeneratingWorkout()).toBeFalse();
  });

  it('should handle dashboard loading error and show error message with retry', () => {
    memberServiceSpy.getProfile.and.returnValue(
      throwError(() => ({ status: 500, message: 'Server error' }))
    );

    component.loadDashboardData();

    expect(component.errorMessage()).toContain('Could not load dashboard information');
    expect(component.isLoading()).toBeFalse();
  });

  it('should ask AI assistant and append user and assistant messages to conversation thread', () => {
    fixture.detectChanges();

    const mockAiResp = {
      query: 'Best workout split for muscle gain',
      response: '### Workout Split\n• **Push-Pull-Legs:** Best for muscle hypertrophy.',
      provider: 'GymAI Fitness Intelligence Engine',
      keyTopics: ['Exercise Science'],
      timestamp: '2026-08-24T12:00:00'
    };

    memberServiceSpy.askAiAssistant.and.returnValue(of(mockAiResp));

    component.aiSearchQuery = 'Best workout split for muscle gain';
    component.askAiAssistant();

    expect(memberServiceSpy.askAiAssistant).toHaveBeenCalledWith({
      query: 'Best workout split for muscle gain',
      language: 'AUTO'
    });
    expect(component.conversationMessages().length).toBe(2);
    expect(component.conversationMessages()[0].sender).toBe('user');
    expect(component.conversationMessages()[0].text).toBe('Best workout split for muscle gain');
    expect(component.conversationMessages()[1].sender).toBe('assistant');
    expect(component.conversationMessages()[1].text).toContain('Push-Pull-Legs');
    expect(component.isAiSearching()).toBeFalse();
  });

  it('should select suggested query and trigger AI search', () => {
    fixture.detectChanges();

    const mockAiResp = {
      query: 'Optimal daily protein intake',
      response: 'Target 1.6 to 2.2g protein per kg body mass.',
      provider: 'GymAI Fitness Intelligence Engine',
      keyTopics: ['Nutrition']
    };

    memberServiceSpy.askAiAssistant.and.returnValue(of(mockAiResp));

    component.selectSuggestedQuery('Optimal daily protein intake');

    expect(memberServiceSpy.askAiAssistant).toHaveBeenCalledWith({
      query: 'Optimal daily protein intake',
      language: 'AUTO'
    });
    expect(component.conversationMessages().length).toBe(2);
  });

  it('should handle AI assistant search error gracefully and retain user question in thread', () => {
    fixture.detectChanges();

    memberServiceSpy.askAiAssistant.and.returnValue(
      throwError(() => ({ error: { message: 'AI search temporarily unavailable' } }))
    );

    component.aiSearchQuery = 'Invalid query';
    component.askAiAssistant();

    expect(component.aiAssistantError()).toBe('AI search temporarily unavailable');
    expect(component.isAiSearching()).toBeFalse();
    expect(component.conversationMessages().length).toBe(1);
    expect(component.conversationMessages()[0].text).toBe('Invalid query');
  });

  it('should clear conversation thread', () => {
    component.conversationMessages.set([
      { id: '1', sender: 'user', text: 'Hello', timestamp: '12:00' },
      { id: '2', sender: 'assistant', text: 'Hi', timestamp: '12:00' }
    ]);
    component.clearConversation();
    expect(component.conversationMessages().length).toBe(0);
  });

  it('should support language selection and send selected language in query', () => {
    fixture.detectChanges();
    const mockAiResp = {
      query: 'पुशअप कैसे करें?',
      response: 'पुशअप करने का सही तरीका...',
      language: 'HI',
      imageUrl: '/assets/exercises/pushup.svg',
      imageTitle: 'Push-up Biomechanics & 45-Degree Elbow Tuck'
    };

    memberServiceSpy.askAiAssistant.and.returnValue(of(mockAiResp));

    component.selectedLanguage = 'HI';
    expect(component.selectedLanguage).toBe('HI');

    component.aiSearchQuery = 'पुशअप कैसे करें?';
    component.askAiAssistant();

    expect(memberServiceSpy.askAiAssistant).toHaveBeenCalledWith({
      query: 'पुशअप कैसे करें?',
      language: 'HI'
    });

    const messages = component.conversationMessages();
    expect(messages.length).toBe(2);
    expect(messages[1].imageUrl).toBe('/assets/exercises/pushup.svg');
    expect(messages[1].imageTitle).toBe('Push-up Biomechanics & 45-Degree Elbow Tuck');
  });

  it('should toggle, open, and close AI assistant modal', () => {
    expect(component.isAssistantOpen()).toBeFalse();

    component.toggleAssistant();
    expect(component.isAssistantOpen()).toBeTrue();

    component.closeAssistant();
    expect(component.isAssistantOpen()).toBeFalse();

    component.openAssistant();
    expect(component.isAssistantOpen()).toBeTrue();
  });

  it('should close assistant modal when Escape key is pressed', () => {
    component.openAssistant();
    expect(component.isAssistantOpen()).toBeTrue();

    component.handleEscape();
    expect(component.isAssistantOpen()).toBeFalse();
  });

  it('should format markdown headers, bullet points, and bold text into HTML', () => {
    const raw = '### Title\n• **Item 1:** Value 1\n• **Item 2:** Value 2';
    const formatted = component.formatAiResponse(raw);

    expect(formatted).toContain('<h3>Title</h3>');
    expect(formatted).toContain('<strong>Item 1:</strong>');
    expect(formatted).toContain('<li>');
    expect(formatted).toContain('<ul>');
  });

  it('should load today challenge on dashboard init', () => {
    fixture.detectChanges();
    expect(memberServiceSpy.getTodayChallenge).toHaveBeenCalled();
    expect(component.todayChallenge()?.title).toBe('20 Push-Ups');
    expect(component.todayChallenge()?.difficulty).toBe('NORMAL');
  });

  it('should open and close challenge modal, and reveal challenge', () => {
    fixture.detectChanges();
    expect(component.isChallengeModalOpen()).toBeFalse();

    component.openChallengeModal();
    expect(component.isChallengeModalOpen()).toBeTrue();

    expect(component.isChallengeRevealed()).toBeFalse();
    component.revealChallenge();
    expect(component.isChallengeRevealed()).toBeTrue();

    component.closeChallengeModal();
    expect(component.isChallengeModalOpen()).toBeFalse();
  });

  it('should accept challenge and transition status to ACCEPTED', () => {
    fixture.detectChanges();

    const acceptedMock: WorkoutChallengeResponse = {
      id: 1,
      challengeDate: '2026-08-25',
      title: '20 Push-Ups',
      exerciseName: 'Push-Ups',
      category: 'Upper Body Power',
      difficulty: 'NORMAL',
      targetValue: 20,
      unit: 'REPS',
      currentProgress: 0,
      xpReward: 50,
      status: 'ACCEPTED'
    };

    memberServiceSpy.acceptChallenge.and.returnValue(of(acceptedMock));

    component.acceptTodayChallenge();
    expect(memberServiceSpy.acceptChallenge).toHaveBeenCalledWith(1);
    expect(component.todayChallenge()?.status).toBe('ACCEPTED');
  });

  it('should add progress and complete challenge', () => {
    fixture.detectChanges();

    const progMock: WorkoutChallengeResponse = {
      id: 1,
      challengeDate: '2026-08-25',
      title: '20 Push-Ups',
      exerciseName: 'Push-Ups',
      category: 'Upper Body Power',
      difficulty: 'NORMAL',
      targetValue: 20,
      unit: 'REPS',
      currentProgress: 20,
      xpReward: 50,
      status: 'ACCEPTED'
    };

    const completedMock: WorkoutChallengeResponse = {
      ...progMock,
      status: 'COMPLETED',
      totalUserXp: 50,
      completedChallengesCount: 1
    };

    memberServiceSpy.updateChallengeProgress.and.returnValue(of(progMock));
    memberServiceSpy.completeChallenge.and.returnValue(of(completedMock));

    component.addChallengeProgress(5);
    expect(memberServiceSpy.updateChallengeProgress).toHaveBeenCalledWith(1, 5);

    component.setChallengeMax();
    expect(memberServiceSpy.updateChallengeProgress).toHaveBeenCalledWith(1, 20);

    component.completeTodayChallenge();
    expect(memberServiceSpy.completeChallenge).toHaveBeenCalledWith(1);
    expect(component.todayChallenge()?.status).toBe('COMPLETED');
    expect(component.todayChallenge()?.totalUserXp).toBe(50);
  });

  it('should submit partial challenge result and update status to PARTIALLY_COMPLETED', () => {
    fixture.detectChanges();

    const partialMock: WorkoutChallengeResponse = {
      id: 1,
      challengeDate: '2026-08-25',
      title: '20 Push-Ups',
      exerciseName: 'Push-Ups',
      category: 'Upper Body Power',
      difficulty: 'NORMAL',
      targetValue: 20,
      unit: 'REPS',
      currentProgress: 10,
      completedQuantity: 10,
      targetQuantity: 20,
      completionPercentage: 50,
      xpReward: 25,
      status: 'PARTIALLY_COMPLETED',
      totalUserXp: 25
    };

    memberServiceSpy.submitChallengeResult.and.returnValue(of(partialMock));

    component.customCompletedQuantity = 10;
    component.submitChallengeResult();

    expect(memberServiceSpy.submitChallengeResult).toHaveBeenCalledWith(1, 10);
    expect(component.todayChallenge()?.status).toBe('PARTIALLY_COMPLETED');
    expect(component.todayChallenge()?.completionPercentage).toBe(50);
    expect(component.todayChallenge()?.xpReward).toBe(25);
  });
});