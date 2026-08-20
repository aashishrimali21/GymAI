package com.gymai.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.dto.*;
import com.gymai.entity.*;
import com.gymai.exception.ResourceNotFoundException;
import com.gymai.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.Period;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Bridges the Spring Boot backend to the Python AI/ML microservice.
 * Calls /recommend/workout or /recommend/diet, persists the returned
 * plan as a normal WorkoutPlan/DietPlan (generatedBy = AI), and logs
 * the interaction to ai_recommendation_logs for the research
 * comparison (algorithm used, execution time, raw input/output JSON).
 */
@Service
@RequiredArgsConstructor
public class AiIntegrationService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final WorkoutPlanRepository workoutPlanRepository;
    private final DietPlanRepository dietPlanRepository;
    private final AiRecommendationLogRepository aiRecommendationLogRepository;

    @Value("${app.ai-service.base-url}")
    private String aiServiceBaseUrl;

    private Long currentMemberId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        com.gymai.security.CustomUserDetails principal =
                (com.gymai.security.CustomUserDetails) auth.getPrincipal();
        return principal.getUserId();
    }

    @Transactional
    public WorkoutPlanResponse generateAiWorkoutPlan(AiRecommendationRequest request) {
        User member = getMember(currentMemberId());
        MemberProfile profile = getProfile(member.getUserId());

        AiServiceResponsePayload response = callAiService("/recommend/workout", profile, request.getAlgorithm());

        WorkoutPlan plan = WorkoutPlan.builder()
                .member(member)
                .generatedBy(GeneratedBy.AI)
                .algorithmUsed(RecommendationAlgorithm.valueOf(request.getAlgorithm().toUpperCase()))
                .goal(profile.getFitnessGoal().name())
                .isActive(true)
                .build();

        List<WorkoutPlanExercise> exercises = response.getPlan().stream()
                .map(item -> WorkoutPlanExercise.builder()
                        .workoutPlan(plan)
                        .dayOfWeek(DayOfWeekEnum.valueOf((String) item.get("dayOfWeek")))
                        .exerciseName((String) item.get("exerciseName"))
                        .sets(asInteger(item.get("sets")))
                        .reps(asInteger(item.get("reps")))
                        .durationMinutes(asInteger(item.get("durationMinutes")))
                        .build())
                .collect(Collectors.toList());
        plan.setExercises(exercises);

        workoutPlanRepository.save(plan);
        logRecommendation(member, RecommendationType.WORKOUT, request.getAlgorithm(), profile, response);

        return toWorkoutResponse(plan);
    }

    @Transactional
    public DietPlanResponse generateAiDietPlan(AiRecommendationRequest request) {
        User member = getMember(currentMemberId());
        MemberProfile profile = getProfile(member.getUserId());

        AiServiceResponsePayload response = callAiService("/recommend/diet", profile, request.getAlgorithm());

        DietPlan plan = DietPlan.builder()
                .member(member)
                .generatedBy(GeneratedBy.AI)
                .algorithmUsed(RecommendationAlgorithm.valueOf(request.getAlgorithm().toUpperCase()))
                .isActive(true)
                .build();

        List<DietPlanMeal> meals = response.getPlan().stream()
                .map(item -> DietPlanMeal.builder()
                        .dietPlan(plan)
                        .mealType(MealType.valueOf((String) item.get("mealType")))
                        .foodItem((String) item.get("foodItem"))
                        .calories(asBigDecimal(item.get("calories")))
                        .proteinG(asBigDecimal(item.get("proteinG")))
                        .build())
                .collect(Collectors.toList());
        plan.setMeals(meals);

        dietPlanRepository.save(plan);
        logRecommendation(member, RecommendationType.DIET, request.getAlgorithm(), profile, response);

        return toDietResponse(plan);
    }

    private AiServiceResponsePayload callAiService(String path, MemberProfile profile, String algorithm) {
        int age = Period.between(profile.getDateOfBirth(), java.time.LocalDate.now()).getYears();

        AiServiceRequestPayload payload = AiServiceRequestPayload.builder()
                .age(age)
                .gender(profile.getGender().name())
                .height_cm(profile.getHeightCm().doubleValue())
                .weight_kg(profile.getWeightKg().doubleValue())
                .activity_level(profile.getActivityLevel().name())
                .fitness_goal(profile.getFitnessGoal().name())
                .algorithm(algorithm.toUpperCase())
                .build();

        return restTemplate.postForObject(
                aiServiceBaseUrl + path, payload, AiServiceResponsePayload.class);
    }

    @Transactional
    protected void logRecommendation(User member, RecommendationType type, String algorithm,
                                       MemberProfile profile, AiServiceResponsePayload response) {
        try {
            AiRecommendationLog log = AiRecommendationLog.builder()
                    .member(member)
                    .recommendationType(type)
                    .algorithmUsed(RecommendationAlgorithm.valueOf(algorithm.toUpperCase()))
                    .inputFeatures(objectMapper.writeValueAsString(Map.of(
                            "gender", profile.getGender().name(),
                            "activityLevel", profile.getActivityLevel().name(),
                            "fitnessGoal", profile.getFitnessGoal().name(),
                            "heightCm", profile.getHeightCm(),
                            "weightKg", profile.getWeightKg()
                    )))
                    .outputResult(objectMapper.writeValueAsString(Map.of(
                            "label", response.getLabel(),
                            "plan", response.getPlan()
                    )))
                    .executionTimeMs((int) Math.round(response.getExecution_time_ms()))
                    .build();
            aiRecommendationLogRepository.save(log);
        } catch (Exception ex) {
            // Logging failure should never block the member from receiving their plan
            System.err.println("Failed to persist AI recommendation log: " + ex.getMessage());
        }
    }

    public List<AiRecommendationLog> getRecommendationHistory(Long memberId) {
        return aiRecommendationLogRepository.findByMember_UserIdOrderByCreatedAtDesc(memberId);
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

    private MemberProfile getProfile(Long memberId) {
        MemberProfile profile = memberProfileRepository.findByUser_UserId(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Please complete your fitness profile first"));
        if (profile.getHeightCm() == null || profile.getWeightKg() == null
                || profile.getDateOfBirth() == null || profile.getGender() == null
                || profile.getActivityLevel() == null || profile.getFitnessGoal() == null) {
            throw new ResourceNotFoundException("Please complete your fitness profile first");
        }
        return profile;
    }

    private Integer asInteger(Object value) {
        if (value == null) return null;
        if (value instanceof Number n) return n.intValue();
        return Integer.parseInt(value.toString());
    }

    private java.math.BigDecimal asBigDecimal(Object value) {
        if (value == null) return null;
        if (value instanceof Number n) return java.math.BigDecimal.valueOf(n.doubleValue());
        return new java.math.BigDecimal(value.toString());
    }

    private WorkoutPlanResponse toWorkoutResponse(WorkoutPlan plan) {
        List<WorkoutExerciseRequest> exerciseDtos = plan.getExercises().stream()
                .map(e -> {
                    WorkoutExerciseRequest dto = new WorkoutExerciseRequest();
                    dto.setDayOfWeek(e.getDayOfWeek().name());
                    dto.setExerciseName(e.getExerciseName());
                    dto.setSets(e.getSets());
                    dto.setReps(e.getReps());
                    dto.setDurationMinutes(e.getDurationMinutes());
                    return dto;
                }).collect(Collectors.toList());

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

    private DietPlanResponse toDietResponse(DietPlan plan) {
        List<DietMealRequest> mealDtos = plan.getMeals().stream()
                .map(m -> {
                    DietMealRequest dto = new DietMealRequest();
                    dto.setMealType(m.getMealType().name());
                    dto.setFoodItem(m.getFoodItem());
                    dto.setCalories(m.getCalories());
                    dto.setProteinG(m.getProteinG());
                    return dto;
                }).collect(Collectors.toList());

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
