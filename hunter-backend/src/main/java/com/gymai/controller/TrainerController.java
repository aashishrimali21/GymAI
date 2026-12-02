package com.gymai.controller;

import com.gymai.dto.*;
import com.gymai.service.TrainerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Trainer-only endpoints: profile setup, assigned members, workout/diet
 * plan creation, progress monitoring, and attendance marking.
 * Access restricted to ROLE_TRAINER (and ROLE_ADMIN) by SecurityConfig.
 */
@RestController
@RequestMapping("/api/trainer")
@RequiredArgsConstructor
@Tag(name = "Trainer", description = "Assigned members, workout/diet plans, progress, attendance")
public class TrainerController {

    private final TrainerService trainerService;

    @Operation(summary = "Create or update the logged-in trainer's profile")
    @PutMapping("/profile")
    public ResponseEntity<ApiResponse> setupProfile(@RequestBody TrainerProfileSetupRequest request) {
        return ResponseEntity.ok(trainerService.setupProfile(request));
    }

    @Operation(summary = "Get trainer dashboard summary statistics")
    @GetMapping("/stats")
    public ResponseEntity<TrainerDashboardStatsResponse> getTrainerStats() {
        return ResponseEntity.ok(trainerService.getTrainerStats());
    }

    @Operation(summary = "List members assigned to the logged-in trainer")
    @GetMapping("/members")
    public ResponseEntity<List<MemberSummaryResponse>> getAssignedMembers() {
        return ResponseEntity.ok(trainerService.getAssignedMembers());
    }

    @Operation(summary = "Get today's real-time activity, progress, attendance, and challenge for an assigned member")
    @GetMapping("/members/{memberId}/today-activity")
    public ResponseEntity<MemberTodayActivityResponse> getMemberTodayActivity(@PathVariable("memberId") Long memberId) {
        return ResponseEntity.ok(trainerService.getMemberTodayActivity(memberId));
    }

    @Operation(summary = "Save or update private coaching notes for an assigned member")
    @PutMapping("/members/{memberId}/notes")
    public ResponseEntity<ApiResponse> updateTrainerNotes(
            @PathVariable("memberId") Long memberId,
            @RequestBody TrainerNotesRequest request) {
        return ResponseEntity.ok(trainerService.updateTrainerNotes(memberId, request.getNotes()));
    }

    @Operation(summary = "Get private coaching notes for an assigned member")
    @GetMapping("/members/{memberId}/notes")
    public ResponseEntity<ApiResponse> getTrainerNotes(@PathVariable("memberId") Long memberId) {
        return ResponseEntity.ok(ApiResponse.builder().success(true).message(trainerService.getTrainerNotes(memberId)).build());
    }

    @Operation(summary = "Assign an AI recommendation model architecture to an assigned member")
    @PostMapping("/members/{memberId}/assign-ai-model")
    public ResponseEntity<ApiResponse> assignAiModel(
            @PathVariable("memberId") Long memberId,
            @Valid @RequestBody AssignAiModelRequest request) {
        return ResponseEntity.ok(trainerService.assignAiModelToMember(memberId, request.getAlgorithm()));
    }

    @Operation(summary = "Create a workout plan for an assigned member")
    @PostMapping("/workout-plans")
    public ResponseEntity<WorkoutPlanResponse> createWorkoutPlan(
            @Valid @RequestBody WorkoutPlanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(trainerService.createWorkoutPlan(request));
    }

    @Operation(summary = "Get workout plan history for a member")
    @GetMapping("/workout-plans/member/{memberId}")
    public ResponseEntity<List<WorkoutPlanResponse>> getWorkoutPlans(@PathVariable("memberId") Long memberId) {
        return ResponseEntity.ok(trainerService.getWorkoutPlansForMember(memberId));
    }

    @Operation(summary = "Create a diet plan for an assigned member")
    @PostMapping("/diet-plans")
    public ResponseEntity<DietPlanResponse> createDietPlan(
            @Valid @RequestBody DietPlanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(trainerService.createDietPlan(request));
    }

    @Operation(summary = "Get diet plan history for a member")
    @GetMapping("/diet-plans/member/{memberId}")
    public ResponseEntity<List<DietPlanResponse>> getDietPlans(@PathVariable("memberId") Long memberId) {
        return ResponseEntity.ok(trainerService.getDietPlansForMember(memberId));
    }

    @Operation(summary = "View a member's progress log history")
    @GetMapping("/members/{memberId}/progress")
    public ResponseEntity<List<ProgressLogResponse>> getMemberProgress(@PathVariable("memberId") Long memberId) {
        return ResponseEntity.ok(trainerService.getMemberProgress(memberId));
    }

    @Operation(summary = "Mark or update attendance for an assigned member")
    @PostMapping("/attendance")
    public ResponseEntity<AttendanceResponse> markAttendance(
            @Valid @RequestBody AttendanceMarkRequest request) {
        return ResponseEntity.ok(trainerService.markAttendance(request));
    }

    @Operation(summary = "Get attendance history for a member")
    @GetMapping("/attendance/member/{memberId}")
    public ResponseEntity<List<AttendanceResponse>> getMemberAttendance(@PathVariable("memberId") Long memberId) {
        return ResponseEntity.ok(trainerService.getMemberAttendance(memberId));
    }

    @Operation(summary = "Get surprise workout mission results for all members assigned to this trainer")
    @GetMapping("/challenges/results")
    public ResponseEntity<List<WorkoutChallengeResponse>> getAssignedMembersChallengeResults() {
        return ResponseEntity.ok(trainerService.getAssignedMembersChallengeResults());
    }
}
