package com.gymai.service;

import com.gymai.dto.*;
import com.gymai.entity.*;
import com.gymai.exception.ResourceNotFoundException;
import com.gymai.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Business logic for the Member module: profile setup, health
 * calculators (BMI, body fat, calories, protein, water), plan viewing,
 * progress logging, and payment/attendance history.
 *
 * The calculator formulas here are the "Rule-Based" arm of the
 * research comparison (Rule-Based vs Decision Tree vs Random Forest) --
 * see ai_recommendation_logs in the schema for where ML-based results
 * will be logged once the AI service is wired in.
 */
@Service
@RequiredArgsConstructor
public class MemberService {

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final WorkoutPlanRepository workoutPlanRepository;
    private final DietPlanRepository dietPlanRepository;
    private final ProgressLogRepository progressLogRepository;
    private final AttendanceRepository attendanceRepository;
    private final PaymentRepository paymentRepository;

    private Long currentMemberId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        com.gymai.security.CustomUserDetails principal =
                (com.gymai.security.CustomUserDetails) auth.getPrincipal();
        return principal.getUserId();
    }

    // ---------- Profile ----------

    @Transactional
    public ApiResponse setupProfile(MemberProfileSetupRequest request) {
        User member = getMember(currentMemberId());

        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId())
                .orElse(MemberProfile.builder().user(member).build());

        profile.setDateOfBirth(request.getDateOfBirth());
        profile.setGender(Gender.valueOf(request.getGender().toUpperCase()));
        profile.setHeightCm(request.getHeightCm());
        profile.setWeightKg(request.getWeightKg());
        profile.setActivityLevel(ActivityLevel.valueOf(request.getActivityLevel().toUpperCase()));
        profile.setFitnessGoal(FitnessGoal.valueOf(request.getFitnessGoal().toUpperCase()));
        profile.setMedicalConditions(request.getMedicalConditions());

        if (request.getDietaryPreference() != null && !request.getDietaryPreference().isBlank()) {
            profile.setDietaryPreference(DietaryPreference.valueOf(request.getDietaryPreference().toUpperCase()));
        }
        if (request.getAiAssistantName() != null && !request.getAiAssistantName().isBlank()) {
            profile.setAiAssistantName(request.getAiAssistantName().trim());
        }

        memberProfileRepository.save(profile);

        return ApiResponse.builder()
                .success(true)
                .message("Profile saved successfully")
                .build();
    }

    @Transactional
    public ApiResponse updateAiAssistantName(String name) {
        User member = getMember(currentMemberId());
        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId())
                .orElse(MemberProfile.builder().user(member).build());
        profile.setAiAssistantName(name != null && !name.isBlank() ? name.trim() : "Gym Buddy");
        memberProfileRepository.save(profile);
        return ApiResponse.builder()
                .success(true)
                .message("AI Assistant name updated successfully")
                .build();
    }

    public MemberProfileResponse getProfile() {
        MemberProfile profile = memberProfileRepository.findByUser_UserId(currentMemberId())
                .orElse(null);
        if (profile == null) {
            return MemberProfileResponse.builder().build();
        }
        return MemberProfileResponse.builder()
                .dateOfBirth(profile.getDateOfBirth())
                .gender(profile.getGender() != null ? profile.getGender().name() : null)
                .heightCm(profile.getHeightCm())
                .weightKg(profile.getWeightKg())
                .activityLevel(profile.getActivityLevel() != null ? profile.getActivityLevel().name() : null)
                .fitnessGoal(profile.getFitnessGoal() != null ? profile.getFitnessGoal().name() : null)
                .medicalConditions(profile.getMedicalConditions())
                .dietaryPreference(profile.getDietaryPreference() != null ? profile.getDietaryPreference().name() : DietaryPreference.NON_VEGETARIAN.name())
                .aiAssistantName(profile.getAiAssistantName() != null ? profile.getAiAssistantName() : "Gym Buddy")
                .assignedAiModel(profile.getAssignedAiModel() != null ? profile.getAssignedAiModel().name() : RecommendationAlgorithm.RULE_BASED.name())
                .assignedTrainerName(profile.getAssignedTrainer() != null
                        ? profile.getAssignedTrainer().getFullName() : null)
                .build();
    }

    // ---------- Calculators ----------

    public BmiResponse calculateBmi() {
        MemberProfile profile = getProfileOrThrow(currentMemberId());
        BigDecimal heightM = profile.getHeightCm().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        BigDecimal bmi = profile.getWeightKg()
                .divide(heightM.multiply(heightM), 2, RoundingMode.HALF_UP);

        String category;
        double bmiVal = bmi.doubleValue();
        if (bmiVal < 18.5) category = "Underweight";
        else if (bmiVal < 25) category = "Normal";
        else if (bmiVal < 30) category = "Overweight";
        else category = "Obese";

        return BmiResponse.builder().bmi(bmi).category(category).build();
    }

    /**
     * Deurenberg formula: BF% = 1.20 * BMI + 0.23 * Age - 10.8 * genderFactor - 5.4
     * (genderFactor = 1 for male, 0 for female). A widely cited rule-based
     * estimate that only needs BMI, age, and gender -- no calipers required.
     */
    public BodyFatResponse calculateBodyFat() {
        MemberProfile profile = getProfileOrThrow(currentMemberId());
        BigDecimal bmi = calculateBmi().getBmi();
        int age = Period.between(profile.getDateOfBirth(), LocalDate.now()).getYears();
        int genderFactor = profile.getGender() == Gender.MALE ? 1 : 0;

        double bodyFat = (1.20 * bmi.doubleValue()) + (0.23 * age) - (10.8 * genderFactor) - 5.4;
        BigDecimal result = BigDecimal.valueOf(Math.max(bodyFat, 0)).setScale(2, RoundingMode.HALF_UP);

        String category;
        boolean isMale = genderFactor == 1;
        double val = result.doubleValue();
        if (isMale) {
            category = val < 6 ? "Essential Fat" : val < 14 ? "Athletic" : val < 18 ? "Fit"
                    : val < 25 ? "Average" : "Above Average";
        } else {
            category = val < 14 ? "Essential Fat" : val < 21 ? "Athletic" : val < 25 ? "Fit"
                    : val < 32 ? "Average" : "Above Average";
        }

        return BodyFatResponse.builder()
                .bodyFatPercent(result)
                .category(category)
                .formulaUsed("Deurenberg (BMI-based estimate)")
                .build();
    }

    /**
     * Mifflin-St Jeor for BMR, scaled by an activity multiplier for TDEE,
     * then adjusted +/-500 kcal for the member's fitness goal.
     * Protein target follows standard sports-nutrition ranges per goal.
     * Water intake follows the common 35 ml/kg baseline, +500ml for
     * higher activity levels.
     */
    public NutritionRequirementResponse calculateNutritionRequirements() {
        MemberProfile profile = getProfileOrThrow(currentMemberId());
        int age = Period.between(profile.getDateOfBirth(), LocalDate.now()).getYears();
        double weight = profile.getWeightKg().doubleValue();
        double height = profile.getHeightCm().doubleValue();
        boolean isMale = profile.getGender() == Gender.MALE;

        double bmr = isMale
                ? (10 * weight) + (6.25 * height) - (5 * age) + 5
                : (10 * weight) + (6.25 * height) - (5 * age) - 161;

        double activityMultiplier = switch (profile.getActivityLevel()) {
            case SEDENTARY -> 1.2;
            case LIGHT -> 1.375;
            case MODERATE -> 1.55;
            case ACTIVE -> 1.725;
            case VERY_ACTIVE -> 1.9;
        };
        double tdee = bmr * activityMultiplier;

        double goalAdjusted = switch (profile.getFitnessGoal()) {
            case WEIGHT_LOSS -> tdee - 500;
            case WEIGHT_GAIN, MUSCLE_GAIN -> tdee + 500;
            case MAINTENANCE, ENDURANCE -> tdee;
        };

        double proteinPerKg = switch (profile.getFitnessGoal()) {
            case MUSCLE_GAIN -> 2.0;
            case WEIGHT_LOSS -> 1.8;
            case WEIGHT_GAIN -> 1.8;
            case ENDURANCE -> 1.6;
            case MAINTENANCE -> 1.4;
        };
        double proteinGrams = weight * proteinPerKg;

        int waterMl = (int) Math.round(weight * 35);
        if (profile.getActivityLevel() == ActivityLevel.ACTIVE
                || profile.getActivityLevel() == ActivityLevel.VERY_ACTIVE) {
            waterMl += 500;
        }

        return NutritionRequirementResponse.builder()
                .bmr(BigDecimal.valueOf(bmr).setScale(1, RoundingMode.HALF_UP))
                .maintenanceCalories(BigDecimal.valueOf(tdee).setScale(1, RoundingMode.HALF_UP))
                .goalAdjustedCalories(BigDecimal.valueOf(goalAdjusted).setScale(1, RoundingMode.HALF_UP))
                .proteinGrams(BigDecimal.valueOf(proteinGrams).setScale(1, RoundingMode.HALF_UP))
                .waterIntakeMl(waterMl)
                .build();
    }

    // ---------- Plans (view-only for members) ----------

    public List<WorkoutPlanResponse> getMyWorkoutPlans() {
        return workoutPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(currentMemberId()).stream()
                .map(this::toWorkoutPlanResponse)
                .collect(Collectors.toList());
    }

    public List<DietPlanResponse> getMyDietPlans() {
        return dietPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(currentMemberId()).stream()
                .map(this::toDietPlanResponse)
                .collect(Collectors.toList());
    }

    // ---------- Progress ----------

    @Transactional
    public ProgressLogResponse addProgressLog(ProgressLogRequest request) {
        User member = getMember(currentMemberId());

        BigDecimal bodyFat = request.getBodyFatPercent();
        BigDecimal bmi = null;
        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId()).orElse(null);
        if (profile != null && profile.getHeightCm() != null) {
            BigDecimal heightM = profile.getHeightCm().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
            bmi = request.getWeightKg().divide(heightM.multiply(heightM), 2, RoundingMode.HALF_UP);
        }

        ProgressLog log = ProgressLog.builder()
                .member(member)
                .logDate(request.getLogDate())
                .weightKg(request.getWeightKg())
                .bodyFatPercent(bodyFat)
                .bmi(bmi)
                .photoUrl(request.getPhotoUrl())
                .notes(request.getNotes())
                .build();

        progressLogRepository.save(log);

        return ProgressLogResponse.builder()
                .progressId(log.getProgressId())
                .logDate(log.getLogDate())
                .weightKg(log.getWeightKg())
                .bodyFatPercent(log.getBodyFatPercent())
                .bmi(log.getBmi())
                .photoUrl(log.getPhotoUrl())
                .notes(log.getNotes())
                .build();
    }

    public List<ProgressLogResponse> getMyProgressHistory() {
        return progressLogRepository.findByMember_UserIdOrderByLogDateAsc(currentMemberId()).stream()
                .map(p -> ProgressLogResponse.builder()
                        .progressId(p.getProgressId())
                        .logDate(p.getLogDate())
                        .weightKg(p.getWeightKg())
                        .bodyFatPercent(p.getBodyFatPercent())
                        .bmi(p.getBmi())
                        .photoUrl(p.getPhotoUrl())
                        .notes(p.getNotes())
                        .build())
                .collect(Collectors.toList());
    }

    // ---------- Attendance & Payments (read-only) ----------

    public List<AttendanceResponse> getMyAttendance() {
        return attendanceRepository.findByMember_UserIdOrderBySessionDateDesc(currentMemberId()).stream()
                .map(a -> AttendanceResponse.builder()
                        .attendanceId(a.getAttendanceId())
                        .memberId(a.getMember().getUserId())
                        .memberName(a.getMember().getFullName())
                        .sessionDate(a.getSessionDate())
                        .checkIn(a.getCheckIn())
                        .checkOut(a.getCheckOut())
                        .build())
                .collect(Collectors.toList());
    }

    public List<PaymentResponse> getMyPayments() {
        return paymentRepository.findByMember_UserIdOrderByPaidAtDesc(currentMemberId()).stream()
                .map(p -> PaymentResponse.builder()
                        .paymentId(p.getPaymentId())
                        .planName(p.getMembership().getPlan().getPlanName())
                        .amount(p.getAmount())
                        .paymentMethod(p.getPaymentMethod().name())
                        .paymentStatus(p.getPaymentStatus().name())
                        .transactionRef(p.getTransactionRef())
                        .paidAt(p.getPaidAt())
                        .build())
                .collect(Collectors.toList());
    }

    // ---------- Helpers ----------

    private User getMember(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        if (user.getRole() != Role.MEMBER) {
            throw new ResourceNotFoundException("User is not a member");
        }
        return user;
    }

    private MemberProfile getProfileOrThrow(Long memberId) {
        MemberProfile profile = memberProfileRepository.findByUser_UserId(memberId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Please complete your fitness profile first"));
        if (profile.getHeightCm() == null || profile.getWeightKg() == null
                || profile.getDateOfBirth() == null || profile.getGender() == null
                || profile.getActivityLevel() == null || profile.getFitnessGoal() == null) {
            throw new ResourceNotFoundException("Please complete your fitness profile first");
        }
        return profile;
    }

    private WorkoutPlanResponse toWorkoutPlanResponse(WorkoutPlan plan) {
        List<WorkoutExerciseRequest> exerciseDtos = plan.getExercises().stream()
                .map(e -> {
                    WorkoutExerciseRequest dto = new WorkoutExerciseRequest();
                    dto.setDayOfWeek(e.getDayOfWeek().name());
                    dto.setExerciseName(e.getExerciseName());
                    dto.setSets(e.getSets());
                    dto.setReps(e.getReps());
                    dto.setDurationMinutes(e.getDurationMinutes());
                    dto.setNotes(e.getNotes());
                    return dto;
                })
                .collect(Collectors.toList());

        return WorkoutPlanResponse.builder()
                .workoutPlanId(plan.getWorkoutPlanId())
                .memberId(plan.getMember().getUserId())
                .memberName(plan.getMember().getFullName())
                .generatedBy(plan.getGeneratedBy().name())
                .goal(plan.getGoal())
                .isActive(plan.getIsActive())
                .createdAt(plan.getCreatedAt())
                .exercises(exerciseDtos)
                .build();
    }

    private DietPlanResponse toDietPlanResponse(DietPlan plan) {
        List<DietMealRequest> mealDtos = plan.getMeals().stream()
                .map(m -> {
                    DietMealRequest dto = new DietMealRequest();
                    dto.setMealType(m.getMealType().name());
                    dto.setFoodItem(m.getFoodItem());
                    dto.setCalories(m.getCalories());
                    dto.setProteinG(m.getProteinG());
                    dto.setCarbsG(m.getCarbsG());
                    dto.setFatsG(m.getFatsG());
                    return dto;
                })
                .collect(Collectors.toList());

        return DietPlanResponse.builder()
                .dietPlanId(plan.getDietPlanId())
                .memberId(plan.getMember().getUserId())
                .memberName(plan.getMember().getFullName())
                .generatedBy(plan.getGeneratedBy().name())
                .totalCalories(plan.getTotalCalories())
                .totalProteinG(plan.getTotalProteinG())
                .waterIntakeMl(plan.getWaterIntakeMl())
                .isActive(plan.getIsActive())
                .createdAt(plan.getCreatedAt())
                .meals(mealDtos)
                .build();
    }
}
