package com.gymai.controller;

import com.gymai.dto.*;
import com.gymai.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Admin-only endpoints for dashboard analytics, member management,
 * trainer management, and membership plan CRUD.
 * Access restricted to ROLE_ADMIN by SecurityConfig ("/api/admin/**").
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Dashboard, member/trainer management, and membership plans")
public class AdminController {

    private final AdminService adminService;

    // ---------- Dashboard ----------

    @Operation(summary = "Get high-level dashboard statistics")
    @GetMapping("/dashboard/stats")
    public ResponseEntity<DashboardStatsResponse> getDashboardStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    // ---------- Members ----------

    @Operation(summary = "List all members (paginated)")
    @GetMapping("/members")
    public ResponseEntity<PagedResponse<MemberSummaryResponse>> getAllMembers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("fullName").ascending());
        return ResponseEntity.ok(adminService.getAllMembers(pageable));
    }

    @Operation(summary = "Get a single member's details")
    @GetMapping("/members/{userId}")
    public ResponseEntity<MemberSummaryResponse> getMemberById(@PathVariable Long userId) {
        return ResponseEntity.ok(adminService.getMemberById(userId));
    }

    @Operation(summary = "Activate or deactivate a member account")
    @PatchMapping("/members/{userId}/status")
    public ResponseEntity<ApiResponse> updateMemberStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UserStatusUpdateRequest request) {
        return ResponseEntity.ok(adminService.updateMemberStatus(userId, request.getIsActive()));
    }

    @Operation(summary = "Assign a trainer to a member")
    @PostMapping("/members/{memberId}/assign-trainer")
    public ResponseEntity<ApiResponse> assignTrainer(
            @PathVariable Long memberId,
            @Valid @RequestBody AssignTrainerRequest request) {
        return ResponseEntity.ok(adminService.assignTrainerToMember(memberId, request.getTrainerId()));
    }

    // ---------- Trainers ----------

    @Operation(summary = "List all trainers (paginated)")
    @GetMapping("/trainers")
    public ResponseEntity<PagedResponse<TrainerSummaryResponse>> getAllTrainers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("fullName").ascending());
        return ResponseEntity.ok(adminService.getAllTrainers(pageable));
    }

    @Operation(summary = "Activate or deactivate a trainer account")
    @PatchMapping("/trainers/{userId}/status")
    public ResponseEntity<ApiResponse> updateTrainerStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UserStatusUpdateRequest request) {
        return ResponseEntity.ok(adminService.updateTrainerStatus(userId, request.getIsActive()));
    }

    // ---------- Membership Plans ----------

    @Operation(summary = "List all membership plans")
    @GetMapping("/membership-plans")
    public ResponseEntity<java.util.List<MembershipPlanResponse>> getAllPlans() {
        return ResponseEntity.ok(adminService.getAllMembershipPlans());
    }

    @Operation(summary = "Create a new membership plan")
    @PostMapping("/membership-plans")
    public ResponseEntity<MembershipPlanResponse> createPlan(
            @Valid @RequestBody MembershipPlanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createMembershipPlan(request));
    }

    @Operation(summary = "Update an existing membership plan")
    @PutMapping("/membership-plans/{planId}")
    public ResponseEntity<MembershipPlanResponse> updatePlan(
            @PathVariable Long planId,
            @Valid @RequestBody MembershipPlanRequest request) {
        return ResponseEntity.ok(adminService.updateMembershipPlan(planId, request));
    }

    @Operation(summary = "Deactivate a membership plan (soft delete)")
    @DeleteMapping("/membership-plans/{planId}")
    public ResponseEntity<ApiResponse> deactivatePlan(@PathVariable Long planId) {
        return ResponseEntity.ok(adminService.deactivateMembershipPlan(planId));
    }
}
