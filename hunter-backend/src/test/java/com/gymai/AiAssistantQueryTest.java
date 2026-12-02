package com.gymai;

import com.gymai.dto.AiAssistantQueryRequest;
import com.gymai.dto.AiAssistantQueryResponse;
import com.gymai.entity.FitnessGoal;
import com.gymai.entity.Gender;
import com.gymai.entity.MemberProfile;
import com.gymai.entity.User;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

public class AiAssistantQueryTest {

    private AiIntegrationService aiIntegrationService;
    private UserRepository userRepository;
    private MemberProfileRepository memberProfileRepository;

    @BeforeEach
    void setUp() {
        RestTemplate restTemplate = Mockito.mock(RestTemplate.class);
        ObjectMapper objectMapper = new ObjectMapper();
        userRepository = Mockito.mock(UserRepository.class);
        memberProfileRepository = Mockito.mock(MemberProfileRepository.class);
        WorkoutPlanRepository workoutPlanRepository = Mockito.mock(WorkoutPlanRepository.class);
        DietPlanRepository dietPlanRepository = Mockito.mock(DietPlanRepository.class);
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

        User mockUser = new User();
        mockUser.setUserId(10L);
        mockUser.setEmail("member@gymai.com");
        mockUser.setRole(com.gymai.entity.Role.MEMBER);
        mockUser.setIsActive(true);

        MemberProfile mockProfile = MemberProfile.builder()
                .memberProfileId(1L)
                .user(mockUser)
                .heightCm(new BigDecimal("175"))
                .weightKg(new BigDecimal("70.0"))
                .gender(Gender.MALE)
                .fitnessGoal(FitnessGoal.MUSCLE_GAIN)
                .dateOfBirth(LocalDate.of(1998, 1, 1))
                .build();

        when(userRepository.findById(10L)).thenReturn(Optional.of(mockUser));
        when(memberProfileRepository.findByUser_UserId(10L)).thenReturn(Optional.of(mockProfile));

        com.gymai.security.CustomUserDetails principal = new com.gymai.security.CustomUserDetails(mockUser);
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    void testCaloriesInTwoBananas() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("How many calories are in 2 bananas?");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertNotNull(res.getResponse());
        assertTrue(res.getResponse().contains("210 kcal") || res.getResponse().contains("105 kcal"),
                "Response should include banana calorie calculations");
        assertTrue(res.getResponse().contains("Potassium") || res.getResponse().contains("Carbohydrates"),
                "Response should include banana micronutrient/carb info");
        assertFalse(res.getResponse().contains("Daily Protein Target: ~"),
                "Should not output generic protein formula");
    }

    @Test
    void testProperWayToDoPushups() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("What is the proper way to do pushups?");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertNotNull(res.getResponse());
        assertTrue(res.getResponse().contains("Push-up") || res.getResponse().contains("push-up"),
                "Response should be about push-up technique");
        assertTrue(res.getResponse().contains("45-degree") || res.getResponse().contains("Elbow Path"),
                "Response should detail elbow angle and form cues");
        assertFalse(res.getResponse().contains("Push-Pull-Legs (PPL) Architecture"),
                "Push-ups should not accidentally match PPL split");
    }

    @Test
    void testFastRunningAlternatives() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("What can I do instead of fast running?");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertNotNull(res.getResponse());
        assertTrue(res.getResponse().contains("Incline Treadmill") || res.getResponse().contains("Rowing") || res.getResponse().contains("Assault"),
                "Response should provide low-impact cardio alternatives");
        assertFalse(res.getResponse().contains("Actionable Advice: Feel free to ask specific questions"),
                "Should not fall into generic fallback");
    }

    @Test
    void testWaterIntakeDuringWorkout() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("How much water should I drink during a workout?");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertNotNull(res.getResponse());
        assertTrue(res.getResponse().contains("150–250 ml") || res.getResponse().contains("Hydration") || res.getResponse().contains("water"),
                "Response should provide hydration and fluid metrics");
        assertFalse(res.getResponse().contains("Progressive Overload Principle"),
                "Water question should not return lifting split");
    }

    @Test
    void testWhatToEatAfterStrengthTraining() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("What should I eat after strength training?");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertNotNull(res.getResponse());
        assertTrue(res.getResponse().contains("Post-Strength Training") || res.getResponse().contains("Protein Synthesis") || res.getResponse().contains("Post-Workout"),
                "Response should provide post-workout nutrition");
        assertTrue(res.getResponse().contains("Protein") && res.getResponse().contains("Carbohydrates"),
                "Response should break down protein and carb recovery targets");
    }

    @Test
    void testHindiLanguageBananaQuery() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("2 केले में कितनी कैलोरी होती है?");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertEquals("HI", res.getLanguage());
        assertTrue(res.getResponse().contains("210 kcal"), "Hindi response should contain 210 kcal");
        assertTrue(res.getResponse().contains("केले"), "Response should be in Hindi");
    }

    @Test
    void testGujaratiLanguagePushupQueryWithDiagram() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("પુશઅપ કેવી રીતે કરવા?");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertEquals("GU", res.getLanguage());
        assertEquals("/assets/exercises/pushup.svg", res.getImageUrl());
        assertEquals("SVG_DIAGRAM", res.getImageType());
        assertTrue(res.getResponse().contains("પુશ-અપ"), "Response should be in Gujarati");
    }

    @Test
    void testHinglishPushupFormQueryWithDiagram() {
        AiAssistantQueryRequest req = new AiAssistantQueryRequest("pushup form dikhao");
        AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);

        assertNotNull(res);
        assertEquals("HINGLISH", res.getLanguage());
        assertEquals("/assets/exercises/pushup.svg", res.getImageUrl());
        assertTrue(res.getResponse().contains("Push-up") || res.getResponse().contains("Elbow Path"), "Should contain form cues");
    }

    @Test
    void testExerciseVisualAttachmentCoverage() {
        String[] queries = {
            "squat form cues",
            "plank technique",
            "how to do lunges",
            "dumbbell bicep curl",
            "overhead shoulder press"
        };
        String[] expectedSvgs = {
            "/assets/exercises/squat.svg",
            "/assets/exercises/plank.svg",
            "/assets/exercises/lunge.svg",
            "/assets/exercises/bicep-curl.svg",
            "/assets/exercises/shoulder-press.svg"
        };

        for (int i = 0; i < queries.length; i++) {
            AiAssistantQueryRequest req = new AiAssistantQueryRequest(queries[i]);
            AiAssistantQueryResponse res = aiIntegrationService.queryAiAssistant(req);
            assertNotNull(res, "Response should not be null for " + queries[i]);
            assertEquals(expectedSvgs[i], res.getImageUrl(), "Expected correct SVG attachment for " + queries[i]);
        }
    }
}
