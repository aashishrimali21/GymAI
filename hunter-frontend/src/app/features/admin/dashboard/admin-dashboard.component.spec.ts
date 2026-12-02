import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { AdminDashboardComponent } from './admin-dashboard.component';
import { AdminService } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  DashboardStatsResponse,
  MemberSummaryResponse,
  TrainerSummaryResponse,
  MembershipPlanResponse,
  PagedResponse
} from '../../../core/models/admin.models';
import { User } from '../../../core/models/auth.models';

describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let fixture: ComponentFixture<AdminDashboardComponent>;
  let adminServiceSpy: jasmine.SpyObj<AdminService>;
  let authServiceStub: Partial<AuthService>;

  const mockAdminUser: User = {
    id: 1,
    fullName: 'System Administrator',
    email: 'admin@gymai.com',
    role: 'ADMIN',
    isActive: true,
    isEmailVerified: true
  };

  const mockStats: DashboardStatsResponse = {
    totalMembers: 12,
    activeMembers: 10,
    totalTrainers: 3,
    activeMemberships: 8,
    expiredMemberships: 1,
    totalMembershipPlans: 4
  };

  const mockMembersPage: PagedResponse<MemberSummaryResponse> = {
    content: [
      {
        userId: 3,
        fullName: 'Priya Member',
        email: 'priya@gymai.com',
        isActive: true,
        fitnessGoal: 'WEIGHT_LOSS',
        assignedTrainerName: 'Rahul Trainer'
      }
    ],
    pageNumber: 0,
    pageSize: 10,
    totalElements: 1,
    totalPages: 1,
    last: true
  };

  const mockTrainersPage: PagedResponse<TrainerSummaryResponse> = {
    content: [
      {
        userId: 2,
        fullName: 'Rahul Trainer',
        email: 'rahul.trainer@gymai.com',
        isActive: true,
        specialization: 'Strength',
        experienceYears: 5,
        assignedMemberCount: 1
      }
    ],
    pageNumber: 0,
    pageSize: 10,
    totalElements: 1,
    totalPages: 1,
    last: true
  };

  const mockPlans: MembershipPlanResponse[] = [
    {
      planId: 1,
      planName: 'Gold 1 Month',
      durationDays: 30,
      price: 2000,
      description: 'Full access',
      isActive: true
    }
  ];

  beforeEach(async () => {
    adminServiceSpy = jasmine.createSpyObj('AdminService', [
      'getDashboardStats',
      'getAllMembers',
      'getMemberById',
      'updateMemberStatus',
      'assignTrainer',
      'getAllTrainers',
      'createTrainer',
      'updateTrainerStatus',
      'getAllMembershipPlans',
      'createMembershipPlan',
      'updateMembershipPlan',
      'deactivateMembershipPlan',
      'getAllChallengeResults'
    ]);

    authServiceStub = {
      currentUser: signal<User | null>(mockAdminUser)
    };

    adminServiceSpy.getDashboardStats.and.returnValue(of(mockStats));
    adminServiceSpy.getAllMembers.and.returnValue(of(mockMembersPage));
    adminServiceSpy.getAllTrainers.and.returnValue(of(mockTrainersPage));
    adminServiceSpy.getAllMembershipPlans.and.returnValue(of(mockPlans));
    adminServiceSpy.getAllChallengeResults.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [AdminDashboardComponent],
      providers: [
        { provide: AdminService, useValue: adminServiceSpy },
        { provide: AuthService, useValue: authServiceStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create admin dashboard, load KPIs and members on init', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.currentUser?.fullName).toBe('System Administrator');
    expect(component.userInitials).toBe('SA');
    expect(adminServiceSpy.getDashboardStats).toHaveBeenCalled();
    expect(adminServiceSpy.getAllMembers).toHaveBeenCalledWith(0, 10);
    expect(component.stats()?.totalMembers).toBe(12);
    expect(component.membersPage()?.content.length).toBe(1);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Priya Member');
    expect(compiled.textContent).toContain('Rahul Trainer');
  });

  it('should toggle member active status', () => {
    fixture.detectChanges();

    adminServiceSpy.updateMemberStatus.and.returnValue(
      of({ success: true, message: 'Member account deactivated successfully' })
    );

    const member = mockMembersPage.content[0];
    component.toggleMemberStatus(member);

    expect(adminServiceSpy.updateMemberStatus).toHaveBeenCalledWith(3, false);
    expect(component.globalSuccessMessage()).toContain('Member account');
  });

  it('should start and submit trainer assignment', () => {
    fixture.detectChanges();

    adminServiceSpy.assignTrainer.and.returnValue(
      of({ success: true, message: 'Trainer assigned successfully' })
    );

    const member = mockMembersPage.content[0];
    component.startAssignTrainer(member);
    expect(component.assigningMember()?.userId).toBe(3);

    component.selectedTrainerId = 2;
    component.submitTrainerAssignment();

    expect(adminServiceSpy.assignTrainer).toHaveBeenCalledWith(3, 2);
    expect(component.assigningMember()).toBeNull();
    expect(component.globalSuccessMessage()).toContain('Trainer assigned');
  });

  it('should toggle trainer active status', () => {
    fixture.detectChanges();

    adminServiceSpy.updateTrainerStatus.and.returnValue(
      of({ success: true, message: 'Trainer account deactivated successfully' })
    );

    const trainer = mockTrainersPage.content[0];
    component.toggleTrainerStatus(trainer);

    expect(adminServiceSpy.updateTrainerStatus).toHaveBeenCalledWith(2, false);
    expect(component.globalSuccessMessage()).toContain('Trainer account');
  });

  it('should submit new membership plan', () => {
    fixture.detectChanges();

    const createdPlan: MembershipPlanResponse = {
      planId: 2,
      planName: 'Platinum 1 Year',
      durationDays: 365,
      price: 18000,
      isActive: true
    };
    adminServiceSpy.createMembershipPlan.and.returnValue(of(createdPlan));

    component.planForm.patchValue({
      planName: 'Platinum 1 Year',
      durationDays: 365,
      price: 18000
    });

    component.submitNewPlan();

    expect(adminServiceSpy.createMembershipPlan).toHaveBeenCalledWith({
      planName: 'Platinum 1 Year',
      durationDays: 365,
      price: 18000,
      description: undefined
    });
    expect(component.globalSuccessMessage()).toContain('Platinum 1 Year');
  });

  it('should deactivate a membership plan', () => {
    fixture.detectChanges();

    adminServiceSpy.deactivateMembershipPlan.and.returnValue(
      of({ success: true, message: 'Membership plan deactivated successfully' })
    );

    component.deactivatePlan(1);

    expect(adminServiceSpy.deactivateMembershipPlan).toHaveBeenCalledWith(1);
    expect(component.globalSuccessMessage()).toContain('deactivated');
  });

  it('should submit new trainer account', () => {
    fixture.detectChanges();

    const createdTrainer: TrainerSummaryResponse = {
      userId: 10,
      fullName: 'Vikram Singh',
      email: 'vikram.trainer@gymai.com',
      phone: '9876543210',
      isActive: true,
      specialization: 'Strength & HIIT',
      experienceYears: 5,
      assignedMemberCount: 0
    };
    adminServiceSpy.createTrainer.and.returnValue(of(createdTrainer));

    component.trainerForm.patchValue({
      fullName: 'Vikram Singh',
      email: 'vikram.trainer@gymai.com',
      password: 'TrainerPassword123',
      phone: '9876543210',
      specialization: 'Strength & HIIT',
      experienceYears: 5,
      bio: 'Certified strength trainer'
    });

    component.submitNewTrainer();

    expect(adminServiceSpy.createTrainer).toHaveBeenCalledWith({
      fullName: 'Vikram Singh',
      email: 'vikram.trainer@gymai.com',
      password: 'TrainerPassword123',
      phone: '9876543210',
      specialization: 'Strength & HIIT',
      experienceYears: 5,
      bio: 'Certified strength trainer'
    });
    expect(component.globalSuccessMessage()).toContain('Vikram Singh');
  });

  it('should handle stats error gracefully', () => {
    adminServiceSpy.getDashboardStats.and.returnValue(
      throwError(() => ({ error: { message: 'Database offline' } }))
    );

    component.refreshAll();

    expect(component.globalErrorMessage()).toBe('Database offline');
  });
});
