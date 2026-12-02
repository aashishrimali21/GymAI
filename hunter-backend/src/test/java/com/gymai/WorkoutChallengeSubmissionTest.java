package com.gymai;

import com.gymai.dto.WorkoutChallengeResponse;
import com.gymai.dto.WorkoutChallengeSubmitRequest;
import com.gymai.entity.*;
import com.gymai.exception.BadRequestException;
import com.gymai.repository.MemberProfileRepository;
import com.gymai.repository.UserRepository;
import com.gymai.repository.WorkoutChallengeRepository;
import com.gymai.service.WorkoutChallengeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

public class WorkoutChallengeSubmissionTest {

    private WorkoutChallengeService challengeService;
    private WorkoutChallengeRepository workoutChallengeRepository;
    private UserRepository userRepository;
    private MemberProfileRepository memberProfileRepository;

    private User mockUser;
    private WorkoutChallenge mockChallenge;

    @BeforeEach
    void setUp() {
        workoutChallengeRepository = Mockito.mock(WorkoutChallengeRepository.class);
        userRepository = Mockito.mock(UserRepository.class);
        memberProfileRepository = Mockito.mock(MemberProfileRepository.class);

        challengeService = new WorkoutChallengeService(
                workoutChallengeRepository,
                userRepository,
                memberProfileRepository
        );

        mockUser = User.builder()
                .userId(1L)
                .fullName("Rahul Member")
                .email("rahul@example.com")
                .role(Role.MEMBER)
                .isActive(true)
                .build();

        mockChallenge = WorkoutChallenge.builder()
                .id(100L)
                .user(mockUser)
                .challengeDate(LocalDate.now())
                .title("15 Push-Ups")
                .exerciseName("Push-Ups")
                .category("Upper Body")
                .difficulty(ChallengeDifficulty.NORMAL)
                .targetValue(15)
                .unit(ChallengeUnit.REPS)
                .currentProgress(0)
                .xpReward(50)
                .status(ChallengeStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();

        when(workoutChallengeRepository.findById(100L)).thenReturn(Optional.of(mockChallenge));
        when(workoutChallengeRepository.save(any(WorkoutChallenge.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void testPartialSubmissionCalculatesPercentageAndStatus() {
        WorkoutChallengeSubmitRequest request = new WorkoutChallengeSubmitRequest(10);
        WorkoutChallengeResponse response = challengeService.submitChallengeResult(1L, 100L, request);

        assertNotNull(response);
        assertEquals(15, response.getTargetValue());
        assertEquals(15, response.getTargetQuantity());
        assertEquals(10, response.getCurrentProgress());
        assertEquals(10, response.getCompletedQuantity());
        assertEquals(66.67, response.getCompletionPercentage());
        assertEquals(ChallengeStatus.PARTIALLY_COMPLETED, response.getStatus());
        assertNotNull(response.getCompletedAt());
    }

    @Test
    void testFullCompletionSubmission() {
        WorkoutChallengeSubmitRequest request = new WorkoutChallengeSubmitRequest(15);
        WorkoutChallengeResponse response = challengeService.submitChallengeResult(1L, 100L, request);

        assertNotNull(response);
        assertEquals(15, response.getCompletedQuantity());
        assertEquals(100.0, response.getCompletionPercentage());
        assertEquals(ChallengeStatus.COMPLETED, response.getStatus());
    }

    @Test
    void testZeroCompletionSubmission() {
        WorkoutChallengeSubmitRequest request = new WorkoutChallengeSubmitRequest(0);
        WorkoutChallengeResponse response = challengeService.submitChallengeResult(1L, 100L, request);

        assertNotNull(response);
        assertEquals(0, response.getCompletedQuantity());
        assertEquals(0.0, response.getCompletionPercentage());
        assertEquals(ChallengeStatus.NOT_COMPLETED, response.getStatus());
    }

    @Test
    void testExceedingTargetIsRejected() {
        WorkoutChallengeSubmitRequest request = new WorkoutChallengeSubmitRequest(20);
        assertThrows(BadRequestException.class, () -> challengeService.submitChallengeResult(1L, 100L, request));
    }

    @Test
    void testNegativeCompletedIsRejected() {
        WorkoutChallengeSubmitRequest request = new WorkoutChallengeSubmitRequest(-5);
        assertThrows(BadRequestException.class, () -> challengeService.submitChallengeResult(1L, 100L, request));
    }

    @Test
    void testCannotSubmitForAnotherMember() {
        WorkoutChallengeSubmitRequest request = new WorkoutChallengeSubmitRequest(10);
        assertThrows(BadRequestException.class, () -> challengeService.submitChallengeResult(999L, 100L, request));
    }

    @Test
    void testDuplicateSubmissionIsBlocked() {
        mockChallenge.setStatus(ChallengeStatus.PARTIALLY_COMPLETED);
        WorkoutChallengeSubmitRequest request = new WorkoutChallengeSubmitRequest(10);
        assertThrows(BadRequestException.class, () -> challengeService.submitChallengeResult(1L, 100L, request));
    }
}
