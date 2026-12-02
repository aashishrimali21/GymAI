package com.gymai;

import com.gymai.dto.AiRecommendationRequest;
import com.gymai.dto.DietPlanResponse;
import com.gymai.dto.WorkoutPlanResponse;
import com.gymai.entity.*;
import com.gymai.repository.*;
import com.gymai.service.AiIntegrationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

public class AiPlanGenerationTest {

    private AiIntegrationService aiIntegrationService;
    private WorkoutPlanRepository workoutPlanRepository;
    private DietPlanRepository dietPlanRepository;
    private UserRepository userRepository;
    private MemberProfileRepository memberProfileRepository;
    private User mockUser;
    private MemberProfile mockProfile;

    @BeforeEach
    void setUp() {
        RestTemplate restTemplate = Mockito.mock(RestTemplate.class);
        ObjectMapper objectMapper = new ObjectMapper();
        userRepository = Mockito.mock(UserRepository.class);
        memberProfileRepository = Mockito.mock(MemberProfileRepository.class);
        workoutPlanRepository = Mockito.mock(WorkoutPlanRepository.class);
        dietPlanRepository = Mockito.mock(DietPlanRepository.class);
        AiRecommendationLogRepository aiRecommendationLogRepository = Mockito.mock(AiRecommendationLogRepository.class);

        aiIntegrationService = new AiIntegrationService(
                restTemplate,
                objectMapper,
                userRepository,
                memberProfileRepository,
                workoutPlanRepository,
                dietPlanRepository,
                aiRecommendationLogRepository
        );

        mockUser = new User();
        mockUser.setUserId(10L);
        mockUser.setEmail("member@gymai.com");
        mockUser.setRole(Role.MEMBER);
        mockUser.setIsActive(true);

        mockProfile = MemberProfile.builder()
                .memberProfileId(1L)
                .user(mockUser)
                .heightCm(new BigDecimal("175"))
                .weightKg(new BigDecimal("70.0"))
                .gender(Gender.MALE)
                .fitnessGoal(FitnessGoal.MUSCLE_GAIN)
                .activityLevel(ActivityLevel.MODERATE)
                .dateOfBirth(LocalDate.of(1998, 1, 1))
                .build();

        when(userRepository.findById(10L)).thenReturn(Optional.of(mockUser));
        when(memberProfileRepository.findByUser_UserId(10L)).thenReturn(Optional.of(mockProfile));

        com.gymai.security.CustomUserDetails principal = new com.gymai.security.CustomUserDetails(mockUser);
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    void testGenerateAiWorkoutPlanDeactivatesPreviousActivePlans() {
        WorkoutPlan oldActivePlan = WorkoutPlan.builder()
                .workoutPlanId(1L)
                .member(mockUser)
                .generatedBy(GeneratedBy.AI)
                .algorithmUsed(RecommendationAlgorithm.RULE_BASED)
                .goal("WEIGHT_LOSS")
                .isActive(true)
                .createdAt(LocalDateTime.now().minusDays(5))
                .build();

        List<WorkoutPlan> existingPlans = new ArrayList<>(List.of(oldActivePlan));
        when(workoutPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(10L)).thenReturn(existingPlans);

        WorkoutPlanResponse response = aiIntegrationService.generateAiWorkoutPlan(new AiRecommendationRequest("RULE_BASED"));

        assertNotNull(response);
        assertTrue(response.getIsActive(), "New AI workout plan must be active");
        assertFalse(oldActivePlan.getIsActive(), "Old active workout plan must be marked inactive");
        verify(workoutPlanRepository, atLeastOnce()).save(oldActivePlan);
        verify(workoutPlanRepository, atLeastOnce()).save(any(WorkoutPlan.class));
        verify(workoutPlanRepository, never()).delete(any());
        verify(workoutPlanRepository, never()).deleteAll(any());
    }

    @Test
    void testGenerateAiDietPlanDeactivatesPreviousActivePlans() {
        DietPlan oldActiveDiet = DietPlan.builder()
                .dietPlanId(1L)
                .member(mockUser)
                .generatedBy(GeneratedBy.AI)
                .algorithmUsed(RecommendationAlgorithm.RULE_BASED)
                .isActive(true)
                .createdAt(LocalDateTime.now().minusDays(5))
                .build();

        List<DietPlan> existingDiets = new ArrayList<>(List.of(oldActiveDiet));
        when(dietPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(10L)).thenReturn(existingDiets);

        DietPlanResponse response = aiIntegrationService.generateAiDietPlan(new AiRecommendationRequest("RULE_BASED"));

        assertNotNull(response);
        assertTrue(response.getIsActive(), "New AI diet plan must be active");
        assertFalse(oldActiveDiet.getIsActive(), "Old active diet plan must be marked inactive");
        verify(dietPlanRepository, atLeastOnce()).save(oldActiveDiet);
        verify(dietPlanRepository, atLeastOnce()).save(any(DietPlan.class));
        verify(dietPlanRepository, never()).delete(any());
        verify(dietPlanRepository, never()).deleteAll(any());
    }
}
