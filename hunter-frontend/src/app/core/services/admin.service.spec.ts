import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AdminService } from './admin.service';
import {
  DashboardStatsResponse,
  MemberSummaryResponse,
  TrainerSummaryResponse,
  MembershipPlanRequest,
  MembershipPlanResponse,
  PagedResponse
} from '../models/admin.models';
import { ApiResponse } from '../models/auth.models';

describe('AdminService', () => {
  let service: AdminService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AdminService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AdminService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should get dashboard statistics', () => {
    const mockStats: DashboardStatsResponse = {
      totalMembers: 20,
      activeMembers: 18,
      totalTrainers: 4,
      activeMemberships: 15,
      expiredMemberships: 2,
      totalMembershipPlans: 3
    };

    service.getDashboardStats().subscribe((res) => {
      expect(res.totalMembers).toBe(20);
      expect(res.activeMembers).toBe(18);
    });

    const req = httpTesting.expectOne('/api/admin/dashboard/stats');
    expect(req.request.method).toBe('GET');
    req.flush(mockStats);
  });

  it('should get paginated members and member by id', () => {
    const mockPagedMembers: PagedResponse<MemberSummaryResponse> = {
      content: [{ userId: 5, fullName: 'Arjun Member', email: 'arjun@gymai.com', isActive: true }],
      pageNumber: 0,
      pageSize: 10,
      totalElements: 1,
      totalPages: 1,
      last: true
    };

    service.getAllMembers(0, 10).subscribe((res) => {
      expect(res.content.length).toBe(1);
    });
    const pagedReq = httpTesting.expectOne('/api/admin/members?page=0&size=10');
    expect(pagedReq.request.method).toBe('GET');
    pagedReq.flush(mockPagedMembers);

    service.getMemberById(5).subscribe((res) => {
      expect(res.fullName).toBe('Arjun Member');
    });
    const singleReq = httpTesting.expectOne('/api/admin/members/5');
    expect(singleReq.request.method).toBe('GET');
    singleReq.flush(mockPagedMembers.content[0]);
  });

  it('should update member status and assign trainer', () => {
    const mockRes: ApiResponse = { success: true, message: 'Updated' };

    service.updateMemberStatus(5, false).subscribe((res) => {
      expect(res.success).toBeTrue();
    });
    const statusReq = httpTesting.expectOne('/api/admin/members/5/status');
    expect(statusReq.request.method).toBe('PATCH');
    expect(statusReq.request.body).toEqual({ isActive: false });
    statusReq.flush(mockRes);

    service.assignTrainer(5, 2).subscribe((res) => {
      expect(res.success).toBeTrue();
    });
    const assignReq = httpTesting.expectOne('/api/admin/members/5/assign-trainer');
    expect(assignReq.request.method).toBe('POST');
    expect(assignReq.request.body).toEqual({ trainerId: 2 });
    assignReq.flush(mockRes);
  });

  it('should get paginated trainers and update trainer status', () => {
    const mockPagedTrainers: PagedResponse<TrainerSummaryResponse> = {
      content: [{ userId: 2, fullName: 'Rahul Trainer', email: 'rahul@gymai.com', isActive: true, assignedMemberCount: 1 }],
      pageNumber: 0,
      pageSize: 10,
      totalElements: 1,
      totalPages: 1,
      last: true
    };

    service.getAllTrainers(0, 10).subscribe((res) => {
      expect(res.content.length).toBe(1);
    });
    const pagedReq = httpTesting.expectOne('/api/admin/trainers?page=0&size=10');
    expect(pagedReq.request.method).toBe('GET');
    pagedReq.flush(mockPagedTrainers);

    service.updateTrainerStatus(2, true).subscribe((res) => {
      expect(res.success).toBeTrue();
    });
    const statusReq = httpTesting.expectOne('/api/admin/trainers/2/status');
    expect(statusReq.request.method).toBe('PATCH');
    expect(statusReq.request.body).toEqual({ isActive: true });
    statusReq.flush({ success: true, message: 'Trainer updated' });
  });

  it('should manage membership plans (list, create, update, deactivate)', () => {
    const mockPlans: MembershipPlanResponse[] = [
      { planId: 1, planName: 'Monthly Gold', durationDays: 30, price: 2000, isActive: true }
    ];

    service.getAllMembershipPlans().subscribe((res) => {
      expect(res.length).toBe(1);
    });
    const listReq = httpTesting.expectOne('/api/admin/membership-plans');
    expect(listReq.request.method).toBe('GET');
    listReq.flush(mockPlans);

    const newPlan: MembershipPlanRequest = { planName: 'Annual Diamond', durationDays: 365, price: 15000 };
    service.createMembershipPlan(newPlan).subscribe((res) => {
      expect(res.planName).toBe('Annual Diamond');
    });
    const createReq = httpTesting.expectOne('/api/admin/membership-plans');
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ planId: 2, ...newPlan, isActive: true });

    service.updateMembershipPlan(2, newPlan).subscribe((res) => {
      expect(res.planId).toBe(2);
    });
    const updateReq = httpTesting.expectOne('/api/admin/membership-plans/2');
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ planId: 2, ...newPlan, isActive: true });

    service.deactivateMembershipPlan(1).subscribe((res) => {
      expect(res.success).toBeTrue();
    });
    const deleteReq = httpTesting.expectOne('/api/admin/membership-plans/1');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ success: true, message: 'Deactivated' });
  });
});
