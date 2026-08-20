package com.gymai.controller;

import com.gymai.dto.*;
import com.gymai.service.MemberService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Member-only endpoints: profile setup, health calculators, plan
 * viewing, progress logging, and payment/attendance history.
 * Access restricted to ROLE_MEMBER (and ROLE_ADMIN) by SecurityConfig
 * ("/api/member/**").
 */
@RestController
@RequestMapping("/api/member")
@RequiredArgsConstructor
@Tag(name = "Member", description = "Profile, calculators, plans, progress, payments")
public class MemberController {

    private final MemberService memberService;
    private final com.gymai.service.AiIntegrationService aiIntegrationService;

    // ---------- Profile ----------

    @Operation(summary = "Create or update the logged-in member's fitness profile")
    @PutMapping("/profile")
    public ResponseEntity<ApiResponse> setupProfile(@Valid @RequestBody MemberProfileSetupRequest request) {
        return ResponseEntity.ok(memberService.setupProfile(request));
    }

    @Operation(summary = "Get the logged-in member's fitness profile")
    @GetMapping("/profile")
    public ResponseEntity<MemberProfileResponse> getProfile() {
        return ResponseEntity.ok(memberService.getProfile());
    }

    // ---------- Calculators ----------

    @Operation(summary = "Calculate BMI from the member's height and weight")
    @GetMapping("/calculators/bmi")
    public ResponseEntity<BmiResponse> getBmi() {
        return ResponseEntity.ok(memberService.calculateBmi());
    }

    @Operation(summary = "Estimate body fat percentage (Deurenberg formula)")
    @GetMapping("/calculators/body-fat")
    public ResponseEntity<BodyFatResponse> getBodyFat() {
        return ResponseEntity.ok(memberService.calculateBodyFat());
    }

    @Operation(summary = "Calculate BMR, calorie, protein, and water targets")
    @GetMapping("/calculators/nutrition")
    public ResponseEntity<NutritionRequirementResponse> getNutritionRequirements() {
        return ResponseEntity.ok(memberService.calculateNutritionRequirements());
    }

    // ---------- Plans ----------

    @Operation(summary = "Get the member's workout plan history")
    @GetMapping("/workout-plans")
    public ResponseEntity<List<WorkoutPlanResponse>> getMyWorkoutPlans() {
        return ResponseEntity.ok(memberService.getMyWorkoutPlans());
    }

    @Operation(summary = "Get the member's diet plan history")
    @GetMapping("/diet-plans")
    public ResponseEntity<List<DietPlanResponse>> getMyDietPlans() {
        return ResponseEntity.ok(memberService.getMyDietPlans());
    }

    // ---------- Progress ----------

    @Operation(summary = "Log a new progress entry (weight, body fat, photo)")
    @PostMapping("/progress")
    public ResponseEntity<ProgressLogResponse> addProgressLog(@Valid @RequestBody ProgressLogRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(memberService.addProgressLog(request));
    }

    @Operation(summary = "Get the member's progress history")
    @GetMapping("/progress")
    public ResponseEntity<List<ProgressLogResponse>> getMyProgress() {
        return ResponseEntity.ok(memberService.getMyProgressHistory());
    }

    // ---------- Attendance & Payments ----------

    @Operation(summary = "Get the member's own attendance history")
    @GetMapping("/attendance")
    public ResponseEntity<List<AttendanceResponse>> getMyAttendance() {
        return ResponseEntity.ok(memberService.getMyAttendance());
    }

    @Operation(summary = "Get the member's own payment history")
    @GetMapping("/payments")
    public ResponseEntity<List<PaymentResponse>> getMyPayments() {
        return ResponseEntity.ok(memberService.getMyPayments());
    }

    // ---------- AI Recommendations ----------

    @Operation(summary = "Generate an AI-based workout plan (Rule-Based / Decision Tree / Random Forest)")
    @PostMapping("/ai/workout-plan")
    public ResponseEntity<WorkoutPlanResponse> generateAiWorkout(
            @RequestBody AiRecommendationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(aiIntegrationService.generateAiWorkoutPlan(request));
    }

    @Operation(summary = "Generate an AI-based diet plan (Rule-Based / Decision Tree / Random Forest)")
    @PostMapping("/ai/diet-plan")
    public ResponseEntity<DietPlanResponse> generateAiDiet(
            @RequestBody AiRecommendationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(aiIntegrationService.generateAiDietPlan(request));
    }
}
