package com.gymai.service;

import com.gymai.dto.WorkoutChallengeProgressRequest;
import com.gymai.dto.WorkoutChallengeResponse;
import com.gymai.dto.WorkoutChallengeSubmitRequest;
import com.gymai.entity.*;
import com.gymai.exception.BadRequestException;
import com.gymai.exception.ResourceNotFoundException;
import com.gymai.repository.MemberProfileRepository;
import com.gymai.repository.UserRepository;
import com.gymai.repository.WorkoutChallengeRepository;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class WorkoutChallengeService {

    private final WorkoutChallengeRepository workoutChallengeRepository;
    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;

    @Data
    @Builder
    private static class ChallengeTemplate {
        private String title;
        private String exerciseName;
        private String category;
        private ChallengeDifficulty difficulty;
        private int targetValue;
        private ChallengeUnit unit;
        private int xpReward;
        private String safetyTip;
    }

    private static final List<ChallengeTemplate> EASY_POOL = List.of(
            ChallengeTemplate.builder().title("10 Wall Push-Ups").exerciseName("Wall Push-Ups").category("Upper Body")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(10).unit(ChallengeUnit.REPS).xpReward(25)
                    .safetyTip("Keep your spine neutral and engage your core throughout the movement.").build(),
            ChallengeTemplate.builder().title("15 Bodyweight Squats").exerciseName("Bodyweight Squats").category("Lower Body")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(15).unit(ChallengeUnit.REPS).xpReward(25)
                    .safetyTip("Drive through your heels and keep your chest lifted.").build(),
            ChallengeTemplate.builder().title("20 Glute Bridges").exerciseName("Glute Bridges").category("Glutes & Core")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(20).unit(ChallengeUnit.REPS).xpReward(25)
                    .safetyTip("Squeeze your glutes at the top of the bridge without hyperextending your lower back.").build(),
            ChallengeTemplate.builder().title("20 Marching High Knees").exerciseName("Marching High Knees").category("Cardio & Core")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(20).unit(ChallengeUnit.REPS).xpReward(25)
                    .safetyTip("Lift each knee toward hip level with controlled rhythm.").build(),
            ChallengeTemplate.builder().title("10 Incline Push-Ups").exerciseName("Incline Push-Ups").category("Upper Body")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(10).unit(ChallengeUnit.REPS).xpReward(25)
                    .safetyTip("Use a stable elevated bench or sturdy table. Lower under control.").build(),
            ChallengeTemplate.builder().title("20-Second Wall Sit").exerciseName("Wall Sit").category("Isometric Legs")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(20).unit(ChallengeUnit.SECONDS).xpReward(25)
                    .safetyTip("Press your back flat against the wall with knees at a comfortable angle.").build(),
            ChallengeTemplate.builder().title("20 Calf Raises").exerciseName("Calf Raises").category("Lower Body")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(20).unit(ChallengeUnit.REPS).xpReward(25)
                    .safetyTip("Pause for a second at the top contraction on each rep.").build(),
            ChallengeTemplate.builder().title("20-Second High Plank").exerciseName("High Plank").category("Core Stability")
                    .difficulty(ChallengeDifficulty.EASY).targetValue(20).unit(ChallengeUnit.SECONDS).xpReward(25)
                    .safetyTip("Align shoulders directly over wrists and keep your hips level.").build()
    );

    private static final List<ChallengeTemplate> NORMAL_POOL = List.of(
            ChallengeTemplate.builder().title("20 Push-Ups").exerciseName("Push-Ups").category("Upper Body Power")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(20).unit(ChallengeUnit.REPS).xpReward(50)
                    .safetyTip("Maintain a straight line from head to heels with full range of motion.").build(),
            ChallengeTemplate.builder().title("30 Bodyweight Squats").exerciseName("Bodyweight Squats").category("Lower Body Endurance")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(30).unit(ChallengeUnit.REPS).xpReward(50)
                    .safetyTip("Break parallel if mobility allows and keep knees tracking over toes.").build(),
            ChallengeTemplate.builder().title("20 Reverse Lunges").exerciseName("Reverse Lunges").category("Legs & Stability")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(20).unit(ChallengeUnit.REPS).xpReward(50)
                    .safetyTip("Step back smoothly and avoid letting your front knee cave inward.").build(),
            ChallengeTemplate.builder().title("30 Mountain Climbers").exerciseName("Mountain Climbers").category("Core & Cardio")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(30).unit(ChallengeUnit.REPS).xpReward(50)
                    .safetyTip("Drive knees forward in a steady cadence while maintaining a flat back.").build(),
            ChallengeTemplate.builder().title("35-Second Elbow Plank").exerciseName("Elbow Plank").category("Core Endurance")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(35).unit(ChallengeUnit.SECONDS).xpReward(50)
                    .safetyTip("Brace your abdominals as if taking a punch and breathe steadily.").build(),
            ChallengeTemplate.builder().title("12 Burpees").exerciseName("Burpees").category("Full Body Metabolic")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(12).unit(ChallengeUnit.REPS).xpReward(50)
                    .safetyTip("Land softly on your feet and maintain controlled pacing.").build(),
            ChallengeTemplate.builder().title("40 Jumping Jacks").exerciseName("Jumping Jacks").category("Cardiovascular")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(40).unit(ChallengeUnit.REPS).xpReward(50)
                    .safetyTip("Land on the balls of your feet with soft knees.").build(),
            ChallengeTemplate.builder().title("30-Second Wall Sit").exerciseName("Wall Sit").category("Quad Endurance")
                    .difficulty(ChallengeDifficulty.NORMAL).targetValue(30).unit(ChallengeUnit.SECONDS).xpReward(50)
                    .safetyTip("Thighs parallel to the ground, hands off your knees.").build()
    );

    private static final List<ChallengeTemplate> HARD_POOL = List.of(
            ChallengeTemplate.builder().title("30 Push-Ups").exerciseName("Push-Ups").category("Upper Body Hypertrophy")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(30).unit(ChallengeUnit.REPS).xpReward(75)
                    .safetyTip("Chest touches 1 inch off the ground on each rep with full lockouts.").build(),
            ChallengeTemplate.builder().title("40 Deep Squats").exerciseName("Deep Squats").category("Lower Body Hypertrophy")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(40).unit(ChallengeUnit.REPS).xpReward(75)
                    .safetyTip("Full depth squats with controlled descent and explosive ascent.").build(),
            ChallengeTemplate.builder().title("30 Walking Lunges").exerciseName("Walking Lunges").category("Unilateral Leg Power")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(30).unit(ChallengeUnit.REPS).xpReward(75)
                    .safetyTip("15 reps per leg. Keep your torso upright and core engaged.").build(),
            ChallengeTemplate.builder().title("50 Mountain Climbers").exerciseName("Mountain Climbers").category("High Intensity Core")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(50).unit(ChallengeUnit.REPS).xpReward(75)
                    .safetyTip("High-speed alternating knee drives while keeping hips steady.").build(),
            ChallengeTemplate.builder().title("60-Second Forearm Plank").exerciseName("Forearm Plank").category("Advanced Core Stability")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(60).unit(ChallengeUnit.SECONDS).xpReward(75)
                    .safetyTip("Engage glutes, quads, and abdominal wall without sagging hips.").build(),
            ChallengeTemplate.builder().title("20 Strict Burpees").exerciseName("Strict Burpees").category("Max Metabolic Conditioning")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(20).unit(ChallengeUnit.REPS).xpReward(75)
                    .safetyTip("Full push-up at the bottom and vertical leap at the top.").build(),
            ChallengeTemplate.builder().title("45-Second Wall Sit").exerciseName("Wall Sit").category("Max Quad Endurance")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(45).unit(ChallengeUnit.SECONDS).xpReward(75)
                    .safetyTip("Maintain strict 90-degree knee bend throughout the full duration.").build(),
            ChallengeTemplate.builder().title("15 Diamond Push-Ups").exerciseName("Diamond Push-Ups").category("Tricep & Chest")
                    .difficulty(ChallengeDifficulty.HARD).targetValue(15).unit(ChallengeUnit.REPS).xpReward(75)
                    .safetyTip("Hands in a diamond index-and-thumb touching formation under your chest.").build()
    );

    @Transactional
    public WorkoutChallengeResponse getOrCreateTodayChallenge(Long userId) {
        LocalDate today = LocalDate.now();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        if (user.getRole() != Role.MEMBER) {
            throw new BadRequestException("Workout challenges are only available for gym members.");
        }

        Optional<WorkoutChallenge> existingOpt = workoutChallengeRepository.findByUser_UserIdAndChallengeDate(userId, today);
        if (existingOpt.isPresent()) {
            return toResponse(existingOpt.get(), userId);
        }

        ChallengeDifficulty difficulty = resolveDifficulty(userId);
        List<ChallengeTemplate> pool = getPoolByDifficulty(difficulty);

        // Fetch recent challenge exercise names to avoid immediate repetition
        List<WorkoutChallenge> recent = workoutChallengeRepository.findTop10ByUser_UserIdOrderByChallengeDateDesc(userId);
        Set<String> recentExercises = recent.stream().map(WorkoutChallenge::getExerciseName).collect(Collectors.toSet());

        List<ChallengeTemplate> candidates = pool.stream()
                .filter(t -> !recentExercises.contains(t.getExerciseName()))
                .collect(Collectors.toList());

        if (candidates.isEmpty()) {
            candidates = pool;
        }

        ChallengeTemplate selected = candidates.get(new Random().nextInt(candidates.size()));

        WorkoutChallenge challenge = WorkoutChallenge.builder()
                .user(user)
                .challengeDate(today)
                .title(selected.getTitle())
                .exerciseName(selected.getExerciseName())
                .category(selected.getCategory())
                .difficulty(selected.getDifficulty())
                .targetValue(selected.getTargetValue())
                .unit(selected.getUnit())
                .currentProgress(0)
                .xpReward(selected.getXpReward())
                .status(ChallengeStatus.PENDING)
                .safetyTip(selected.getSafetyTip())
                .createdAt(LocalDateTime.now())
                .build();

        WorkoutChallenge saved = workoutChallengeRepository.save(challenge);
        log.info("Generated new AWAKEN challenge for user {} on {}: {}", userId, today, saved.getTitle());
        return toResponse(saved, userId);
    }

    @Transactional
    public WorkoutChallengeResponse acceptChallenge(Long userId, Long challengeId) {
        WorkoutChallenge challenge = getOwnedChallenge(userId, challengeId);
        if (challenge.getStatus() == ChallengeStatus.PENDING) {
            challenge.setStatus(ChallengeStatus.ACCEPTED);
            challenge.setAcceptedAt(LocalDateTime.now());
            workoutChallengeRepository.save(challenge);
        }
        return toResponse(challenge, userId);
    }

    @Transactional
    public WorkoutChallengeResponse updateProgress(Long userId, Long challengeId, WorkoutChallengeProgressRequest req) {
        WorkoutChallenge challenge = getOwnedChallenge(userId, challengeId);
        if (challenge.getStatus() == ChallengeStatus.COMPLETED
                || challenge.getStatus() == ChallengeStatus.PARTIALLY_COMPLETED
                || challenge.getStatus() == ChallengeStatus.NOT_COMPLETED) {
            throw new BadRequestException("This challenge has already been completed/submitted.");
        }

        if (challenge.getStatus() == ChallengeStatus.PENDING) {
            challenge.setStatus(ChallengeStatus.ACCEPTED);
            challenge.setAcceptedAt(LocalDateTime.now());
        }

        int newProgress = Math.max(0, Math.min(req.getProgress(), challenge.getTargetValue()));
        challenge.setCurrentProgress(newProgress);

        workoutChallengeRepository.save(challenge);
        return toResponse(challenge, userId);
    }

    @Transactional
    public WorkoutChallengeResponse submitChallengeResult(Long userId, Long challengeId, WorkoutChallengeSubmitRequest req) {
        WorkoutChallenge challenge = getOwnedChallenge(userId, challengeId);
        if (challenge.getStatus() == ChallengeStatus.COMPLETED
                || challenge.getStatus() == ChallengeStatus.PARTIALLY_COMPLETED
                || challenge.getStatus() == ChallengeStatus.NOT_COMPLETED) {
            throw new BadRequestException("This mission result has already been submitted.");
        }

        if (req == null || req.getCompletedQuantity() == null) {
            throw new BadRequestException("Completed quantity is required.");
        }

        int completed = req.getCompletedQuantity();
        int target = challenge.getTargetValue();

        if (completed < 0 || completed > target) {
            throw new BadRequestException(
                    String.format("Invalid completed quantity (%d). Must be between 0 and the target (%d).", completed, target)
            );
        }

        if (challenge.getStatus() == ChallengeStatus.PENDING) {
            challenge.setAcceptedAt(LocalDateTime.now());
        }

        challenge.setCurrentProgress(completed);
        challenge.setCompletedAt(LocalDateTime.now());

        if (completed == target) {
            challenge.setStatus(ChallengeStatus.COMPLETED);
        } else if (completed > 0) {
            challenge.setStatus(ChallengeStatus.PARTIALLY_COMPLETED);
        } else {
            challenge.setStatus(ChallengeStatus.NOT_COMPLETED);
        }

        WorkoutChallenge saved = workoutChallengeRepository.save(challenge);
        log.info("User {} submitted mission {} result: {}/{} ({})", userId, challenge.getId(), completed, target, saved.getStatus());
        return toResponse(saved, userId);
    }

    @Transactional
    public WorkoutChallengeResponse completeChallenge(Long userId, Long challengeId) {
        WorkoutChallenge challenge = getOwnedChallenge(userId, challengeId);
        if (challenge.getStatus() == ChallengeStatus.COMPLETED) {
            return toResponse(challenge, userId);
        }

        if (challenge.getCurrentProgress() < challenge.getTargetValue()) {
            throw new BadRequestException(
                    String.format("Target not reached. Current: %d/%d %s",
                            challenge.getCurrentProgress(), challenge.getTargetValue(), challenge.getUnit())
            );
        }

        challenge.setStatus(ChallengeStatus.COMPLETED);
        challenge.setCompletedAt(LocalDateTime.now());
        workoutChallengeRepository.save(challenge);
        log.info("User {} completed AWAKEN challenge {} (+{} XP)", userId, challenge.getTitle(), challenge.getXpReward());
        return toResponse(challenge, userId);
    }

    @Transactional(readOnly = true)
    public List<WorkoutChallengeResponse> getChallengeHistory(Long userId) {
        return workoutChallengeRepository.findTop10ByUser_UserIdOrderByChallengeDateDesc(userId)
                .stream()
                .map(c -> toResponse(c, userId))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<WorkoutChallengeResponse> getTrainerAssignedChallengeResults(Long trainerId) {
        List<MemberProfile> assignedProfiles = memberProfileRepository.findByAssignedTrainer_UserId(trainerId);
        List<Long> memberIds = assignedProfiles.stream()
                .map(mp -> mp.getUser().getUserId())
                .collect(Collectors.toList());

        if (memberIds.isEmpty()) {
            return Collections.emptyList();
        }

        return workoutChallengeRepository.findByUser_UserIdInOrderByChallengeDateDescCreatedAtDesc(memberIds)
                .stream()
                .map(c -> toResponse(c, c.getUser().getUserId()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<WorkoutChallengeResponse> getAdminAllChallengeResults() {
        return workoutChallengeRepository.findAllByOrderByChallengeDateDescCreatedAtDesc()
                .stream()
                .map(c -> toResponse(c, c.getUser().getUserId()))
                .collect(Collectors.toList());
    }

    private WorkoutChallenge getOwnedChallenge(Long userId, Long challengeId) {
        WorkoutChallenge challenge = workoutChallengeRepository.findById(challengeId)
                .orElseThrow(() -> new ResourceNotFoundException("Challenge not found: " + challengeId));
        if (!challenge.getUser().getUserId().equals(userId)) {
            throw new BadRequestException("You do not have permission to access this challenge.");
        }
        return challenge;
    }

    private ChallengeDifficulty resolveDifficulty(Long userId) {
        Optional<MemberProfile> profileOpt = memberProfileRepository.findByUser_UserId(userId);
        if (profileOpt.isEmpty() || profileOpt.get().getActivityLevel() == null) {
            return ChallengeDifficulty.EASY;
        }

        ActivityLevel level = profileOpt.get().getActivityLevel();
        return switch (level) {
            case SEDENTARY, LIGHT -> ChallengeDifficulty.EASY;
            case MODERATE, ACTIVE -> ChallengeDifficulty.NORMAL;
            case VERY_ACTIVE -> ChallengeDifficulty.HARD;
        };
    }

    private List<ChallengeTemplate> getPoolByDifficulty(ChallengeDifficulty difficulty) {
        return switch (difficulty) {
            case EASY -> EASY_POOL;
            case NORMAL -> NORMAL_POOL;
            case HARD -> HARD_POOL;
        };
    }

    private WorkoutChallengeResponse toResponse(WorkoutChallenge c, Long userId) {
        Long totalXp = workoutChallengeRepository.calculateTotalEarnedXp(userId);
        Long completedCount = workoutChallengeRepository.countByUser_UserIdAndStatus(userId, ChallengeStatus.COMPLETED);

        int target = Math.max(1, c.getTargetValue());
        int progress = c.getCurrentProgress();
        double pct = Math.round((progress * 100.0 / target) * 100.0) / 100.0;

        String memberName = c.getUser() != null ? c.getUser().getFullName() : null;
        String trainerName = null;
        if (c.getUser() != null) {
            Optional<MemberProfile> mpOpt = memberProfileRepository.findByUser_UserId(c.getUser().getUserId());
            if (mpOpt.isPresent() && mpOpt.get().getAssignedTrainer() != null) {
                trainerName = mpOpt.get().getAssignedTrainer().getFullName();
            }
        }

        return WorkoutChallengeResponse.builder()
                .id(c.getId())
                .memberId(c.getUser() != null ? c.getUser().getUserId() : userId)
                .memberName(memberName)
                .trainerName(trainerName)
                .challengeDate(c.getChallengeDate())
                .title(c.getTitle())
                .exerciseName(c.getExerciseName())
                .category(c.getCategory())
                .difficulty(c.getDifficulty())
                .targetValue(c.getTargetValue())
                .targetQuantity(c.getTargetValue())
                .unit(c.getUnit())
                .currentProgress(c.getCurrentProgress())
                .completedQuantity(c.getCurrentProgress())
                .completionPercentage(pct)
                .xpReward(c.getXpReward())
                .status(c.getStatus())
                .safetyTip(c.getSafetyTip())
                .acceptedAt(c.getAcceptedAt())
                .completedAt(c.getCompletedAt())
                .submittedAt(c.getCompletedAt())
                .totalUserXp(totalXp != null ? totalXp : 0L)
                .completedChallengesCount(completedCount != null ? completedCount : 0L)
                .build();
    }
}
