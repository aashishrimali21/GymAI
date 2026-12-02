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

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Business logic for the Trainer module: profile setup, viewing
 * assigned members, generating workout/diet plans, monitoring
 * progress, and marking attendance.
 */
@Service
@RequiredArgsConstructor
public class TrainerService {

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final TrainerProfileRepository trainerProfileRepository;
    private final WorkoutPlanRepository workoutPlanRepository;
    private final DietPlanRepository dietPlanRepository;
    private final ProgressLogRepository progressLogRepository;
    private final AttendanceRepository attendanceRepository;
    private final WorkoutChallengeRepository workoutChallengeRepository;
    private final WorkoutChallengeService workoutChallengeService;

    /**
     * Resolves the currently authenticated trainer's user id from the
     * Spring Security context (set by JwtAuthFilter).
     */
    private Long currentTrainerId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        com.gymai.security.CustomUserDetails principal =
                (com.gymai.security.CustomUserDetails) auth.getPrincipal();
        return principal.getUserId();
    }

    // ---------- Profile ----------

    @Transactional
    public ApiResponse setupProfile(TrainerProfileSetupRequest request) {
        User trainer = getTrainer(currentTrainerId());

        TrainerProfile profile = trainerProfileRepository.findByUser_UserId(trainer.getUserId())
                .orElse(TrainerProfile.builder().user(trainer).build());

        profile.setSpecialization(request.getSpecialization());
        profile.setExperienceYears(request.getExperienceYears());
        profile.setBio(request.getBio());
        trainerProfileRepository.save(profile);

        return ApiResponse.builder()
                .success(true)
                .message("Trainer profile saved successfully")
                .build();
    }

    // ---------- Dashboard Stats & Assigned Members ----------

    public TrainerDashboardStatsResponse getTrainerStats() {
        Long trainerId = currentTrainerId();
        List<MemberProfile> assigned = memberProfileRepository.findByAssignedTrainer_UserId(trainerId);
        long totalAssigned = assigned.size();
        LocalDate today = LocalDate.now();

        long presentToday = 0;
        long showingProgress = 0;
        long needingAttention = 0;

        for (MemberProfile mp : assigned) {
            Long memberId = mp.getUser().getUserId();
            // Today's attendance
            Optional<Attendance> todayAtt = attendanceRepository.findByMember_UserIdAndSessionDate(memberId, today);
            boolean isPresent = todayAtt.isPresent() && !"ABSENT".equalsIgnoreCase(todayAtt.get().getStatus()) && todayAtt.get().getCheckIn() != null;
            if (isPresent) {
                presentToday++;
            }

            // Progress logs
            List<ProgressLog> logs = progressLogRepository.findByMember_UserIdOrderByLogDateAsc(memberId);
            if (logs.size() >= 2) {
                ProgressLog first = logs.get(0);
                ProgressLog last = logs.get(logs.size() - 1);
                FitnessGoal goal = mp.getFitnessGoal();
                if (goal == FitnessGoal.WEIGHT_LOSS) {
                    if (last.getWeightKg() != null && first.getWeightKg() != null && last.getWeightKg().compareTo(first.getWeightKg()) <= 0) {
                        showingProgress++;
                    }
                } else if (goal == FitnessGoal.MUSCLE_GAIN || goal == FitnessGoal.WEIGHT_GAIN) {
                    if (last.getWeightKg() != null && first.getWeightKg() != null && last.getWeightKg().compareTo(first.getWeightKg()) >= 0) {
                        showingProgress++;
                    }
                } else {
                    showingProgress++;
                }
            } else if (logs.size() == 1) {
                showingProgress++;
            }

            // Needing attention check
            LocalDate sevenDaysAgo = today.minusDays(7);
            List<Attendance> recentAtt = attendanceRepository.findByMember_UserIdAndSessionDateBetweenOrderBySessionDateDesc(memberId, sevenDaysAgo, today);
            boolean hasRecentAttendance = recentAtt.stream().anyMatch(a -> !"ABSENT".equalsIgnoreCase(a.getStatus()) && a.getCheckIn() != null);

            LocalDate fourteenDaysAgo = today.minusDays(14);
            boolean hasRecentProgress = logs.stream().anyMatch(l -> l.getLogDate() != null && !l.getLogDate().isBefore(fourteenDaysAgo));

            if ((!hasRecentAttendance && totalAssigned > 0) || (!hasRecentProgress && logs.isEmpty())) {
                needingAttention++;
            }
        }

        long absentToday = Math.max(0, totalAssigned - presentToday);

        return TrainerDashboardStatsResponse.builder()
                .totalAssignedMembers(totalAssigned)
                .presentToday(presentToday)
                .absentToday(absentToday)
                .membersShowingProgress(showingProgress)
                .membersNeedingAttention(needingAttention)
                .build();
    }

    public List<MemberSummaryResponse> getAssignedMembers() {
        Long trainerId = currentTrainerId();
        LocalDate today = LocalDate.now();

        return memberProfileRepository.findByAssignedTrainer_UserId(trainerId).stream()
                .map(mp -> {
                    Optional<Attendance> todayAtt = attendanceRepository.findByMember_UserIdAndSessionDate(mp.getUser().getUserId(), today);
                    boolean isPresentToday = todayAtt.isPresent() && !"ABSENT".equalsIgnoreCase(todayAtt.get().getStatus()) && todayAtt.get().getCheckIn() != null;
                    return MemberSummaryResponse.builder()
                            .userId(mp.getUser().getUserId())
                            .fullName(mp.getUser().getFullName())
                            .email(mp.getUser().getEmail())
                            .phone(mp.getUser().getPhone())
                            .isActive(mp.getUser().getIsActive())
                            .isEmailVerified(mp.getUser().getIsEmailVerified())
                            .fitnessGoal(mp.getFitnessGoal() != null ? mp.getFitnessGoal().name() : null)
                            .assignedTrainerName(mp.getAssignedTrainer().getFullName())
                            .assignedAiModel(mp.getAssignedAiModel() != null ? mp.getAssignedAiModel().name() : RecommendationAlgorithm.RULE_BASED.name())
                            .dietaryPreference(mp.getDietaryPreference() != null ? mp.getDietaryPreference().name() : DietaryPreference.NON_VEGETARIAN.name())
                            .trainerNotes(mp.getTrainerNotes())
                            .isPresentToday(isPresentToday)
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public ApiResponse assignAiModelToMember(Long memberId, RecommendationAlgorithm algorithm) {
        Long trainerId = currentTrainerId();
        User member = getAssignedMemberOrThrow(trainerId, memberId);
        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId())
                .orElse(MemberProfile.builder().user(member).build());

        profile.setAssignedAiModel(algorithm);
        memberProfileRepository.save(profile);

        return ApiResponse.builder()
                .success(true)
                .message("AI Model '" + algorithm.name() + "' assigned to member '" + member.getFullName() + "' successfully")
                .build();
    }

    // ---------- Today's Member Activity & Trainer Notes ----------

    public MemberTodayActivityResponse getMemberTodayActivity(Long memberId) {
        Long trainerId = currentTrainerId();
        User member = getAssignedMemberOrThrow(trainerId, memberId);
        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId()).orElse(null);
        LocalDate today = LocalDate.now();

        // Attendance Today
        Attendance todayAtt = attendanceRepository.findByMember_UserIdAndSessionDate(member.getUserId(), today).orElse(null);
        AttendanceResponse attResp = (todayAtt != null) ? toAttendanceResponse(todayAtt) : null;

        // Attendance metrics: Percentage & Streak
        List<Attendance> allAtt = attendanceRepository.findByMember_UserIdOrderBySessionDateDesc(member.getUserId());
        long totalSessions = allAtt.size();
        long presentSessions = allAtt.stream().filter(a -> !"ABSENT".equalsIgnoreCase(a.getStatus()) && a.getCheckIn() != null).count();
        double attPercentage = totalSessions > 0 ? Math.round(((double) presentSessions / totalSessions) * 1000.0) / 10.0 : 0.0;

        int streak = 0;
        LocalDate checkDate = today;
        Optional<Attendance> attOnCheck = attendanceRepository.findByMember_UserIdAndSessionDate(member.getUserId(), checkDate);
        if (attOnCheck.isEmpty() || "ABSENT".equalsIgnoreCase(attOnCheck.get().getStatus()) || attOnCheck.get().getCheckIn() == null) {
            checkDate = today.minusDays(1);
        }
        while (true) {
            Optional<Attendance> a = attendanceRepository.findByMember_UserIdAndSessionDate(member.getUserId(), checkDate);
            if (a.isPresent() && !"ABSENT".equalsIgnoreCase(a.get().getStatus()) && a.get().getCheckIn() != null) {
                streak++;
                checkDate = checkDate.minusDays(1);
            } else {
                break;
            }
        }

        // Progress Log Today
        List<ProgressLog> logs = progressLogRepository.findByMember_UserIdOrderByLogDateAsc(member.getUserId());
        ProgressLog todayLog = logs.stream().filter(l -> today.equals(l.getLogDate())).findFirst().orElse(null);
        ProgressLogResponse todayLogResp = (todayLog != null) ? toProgressLogResponse(todayLog) : null;

        // Scheduled Workout Today
        WorkoutPlan activePlan = workoutPlanRepository.findTopByMember_UserIdAndIsActiveTrueOrderByCreatedAtDesc(member.getUserId()).orElse(null);
        String activeGoal = (activePlan != null) ? activePlan.getGoal() : null;
        List<WorkoutExerciseRequest> todayExercises = new java.util.ArrayList<>();
        if (activePlan != null && activePlan.getExercises() != null) {
            String dayAbbr = today.getDayOfWeek().name().substring(0, 3);
            DayOfWeekEnum currentDayEnum = DayOfWeekEnum.valueOf(dayAbbr);
            todayExercises = activePlan.getExercises().stream()
                    .filter(e -> e.getDayOfWeek() == currentDayEnum)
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
        }

        // Today's Challenge
        WorkoutChallenge challenge = workoutChallengeRepository.findByUser_UserIdAndChallengeDate(member.getUserId(), today).orElse(null);
        WorkoutChallengeResponse challengeResp = (challenge != null) ? toChallengeResponse(challenge) : null;
        long completedChallenges = workoutChallengeRepository.countByUser_UserIdAndStatus(member.getUserId(), ChallengeStatus.COMPLETED);

        String notes = (profile != null) ? profile.getTrainerNotes() : null;

        return MemberTodayActivityResponse.builder()
                .memberId(member.getUserId())
                .memberName(member.getFullName())
                .sessionDate(today)
                .attendance(attResp)
                .todayProgressLog(todayLogResp)
                .activeWorkoutPlanGoal(activeGoal)
                .assignedWorkoutToday(todayExercises)
                .todayChallenge(challengeResp)
                .totalChallengesCompleted(completedChallenges)
                .attendancePercentage(attPercentage)
                .attendanceStreak(streak)
                .trainerNotes(notes)
                .build();
    }

    @Transactional
    public ApiResponse updateTrainerNotes(Long memberId, String notes) {
        Long trainerId = currentTrainerId();
        User member = getAssignedMemberOrThrow(trainerId, memberId);
        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId())
                .orElse(MemberProfile.builder().user(member).build());

        profile.setTrainerNotes(notes);
        memberProfileRepository.save(profile);

        return ApiResponse.builder()
                .success(true)
                .message("Trainer notes saved successfully for " + member.getFullName())
                .build();
    }

    public String getTrainerNotes(Long memberId) {
        Long trainerId = currentTrainerId();
        User member = getAssignedMemberOrThrow(trainerId, memberId);
        return memberProfileRepository.findByUser_UserId(member.getUserId())
                .map(MemberProfile::getTrainerNotes)
                .orElse("");
    }

    // ---------- Workout Plans ----------

    @Transactional
    public WorkoutPlanResponse createWorkoutPlan(WorkoutPlanRequest request) {
        User trainer = getTrainer(currentTrainerId());
        User member = getAssignedMemberOrThrow(trainer.getUserId(), request.getMemberId());

        WorkoutPlan plan = WorkoutPlan.builder()
                .member(member)
                .trainer(trainer)
                .generatedBy(GeneratedBy.TRAINER)
                .goal(request.getGoal())
                .isActive(true)
                .build();

        List<WorkoutPlanExercise> exercises = request.getExercises().stream()
                .map(e -> WorkoutPlanExercise.builder()
                        .workoutPlan(plan)
                        .dayOfWeek(DayOfWeekEnum.valueOf(e.getDayOfWeek().toUpperCase()))
                        .exerciseName(e.getExerciseName())
                        .sets(e.getSets())
                        .reps(e.getReps())
                        .durationMinutes(e.getDurationMinutes())
                        .notes(e.getNotes())
                        .build())
                .collect(Collectors.toList());

        plan.setExercises(exercises);
        workoutPlanRepository.save(plan);

        return toWorkoutPlanResponse(plan);
    }

    public List<WorkoutPlanResponse> getWorkoutPlansForMember(Long memberId) {
        Long trainerId = currentTrainerId();
        getAssignedMemberOrThrow(trainerId, memberId);

        return workoutPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(memberId).stream()
                .map(this::toWorkoutPlanResponse)
                .collect(Collectors.toList());
    }

    // ---------- Diet Plans ----------

    @Transactional
    public DietPlanResponse createDietPlan(DietPlanRequest request) {
        User trainer = getTrainer(currentTrainerId());
        User member = getAssignedMemberOrThrow(trainer.getUserId(), request.getMemberId());

        DietPlan plan = DietPlan.builder()
                .member(member)
                .trainer(trainer)
                .generatedBy(GeneratedBy.TRAINER)
                .totalCalories(request.getTotalCalories())
                .totalProteinG(request.getTotalProteinG())
                .waterIntakeMl(request.getWaterIntakeMl())
                .isActive(true)
                .build();

        List<DietPlanMeal> meals = request.getMeals().stream()
                .map(m -> DietPlanMeal.builder()
                        .dietPlan(plan)
                        .mealType(MealType.valueOf(m.getMealType().toUpperCase()))
                        .foodItem(m.getFoodItem())
                        .calories(m.getCalories())
                        .proteinG(m.getProteinG())
                        .carbsG(m.getCarbsG())
                        .fatsG(m.getFatsG())
                        .build())
                .collect(Collectors.toList());

        plan.setMeals(meals);
        dietPlanRepository.save(plan);

        return toDietPlanResponse(plan);
    }

    public List<DietPlanResponse> getDietPlansForMember(Long memberId) {
        Long trainerId = currentTrainerId();
        getAssignedMemberOrThrow(trainerId, memberId);

        return dietPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(memberId).stream()
                .map(this::toDietPlanResponse)
                .collect(Collectors.toList());
    }

    // ---------- Progress Monitoring ----------

    public List<ProgressLogResponse> getMemberProgress(Long memberId) {
        Long trainerId = currentTrainerId();
        getAssignedMemberOrThrow(trainerId, memberId);

        return progressLogRepository.findByMember_UserIdOrderByLogDateAsc(memberId).stream()
                .map(this::toProgressLogResponse)
                .collect(Collectors.toList());
    }

    // ---------- Attendance ----------

    @Transactional
    public AttendanceResponse markAttendance(AttendanceMarkRequest request) {
        User trainer = getTrainer(currentTrainerId());
        User member = getAssignedMemberOrThrow(trainer.getUserId(), request.getMemberId());

        Attendance attendance = attendanceRepository
                .findByMember_UserIdAndSessionDate(member.getUserId(), request.getSessionDate())
                .orElse(Attendance.builder()
                        .member(member)
                        .trainer(trainer)
                        .sessionDate(request.getSessionDate())
                        .build());

        String status = request.getStatus();
        if ("ABSENT".equalsIgnoreCase(status)) {
            attendance.setStatus("ABSENT");
            attendance.setCheckIn(null);
            attendance.setCheckOut(null);
        } else {
            attendance.setStatus("PRESENT");
            if (request.getCheckIn() != null) {
                attendance.setCheckIn(request.getCheckIn());
            } else if (attendance.getCheckIn() == null) {
                attendance.setCheckIn(java.time.LocalTime.of(8, 0));
            }
            if (request.getCheckOut() != null) {
                attendance.setCheckOut(request.getCheckOut());
            }
        }
        attendance.setTrainer(trainer);

        attendanceRepository.save(attendance);

        return toAttendanceResponse(attendance);
    }

    public List<AttendanceResponse> getMemberAttendance(Long memberId) {
        Long trainerId = currentTrainerId();
        getAssignedMemberOrThrow(trainerId, memberId);

        return attendanceRepository.findByMember_UserIdOrderBySessionDateDesc(memberId).stream()
                .map(this::toAttendanceResponse)
                .collect(Collectors.toList());
    }

    // ---------- Helpers ----------

    private User getTrainer(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Trainer not found"));
        if (user.getRole() != Role.TRAINER) {
            throw new ResourceNotFoundException("User is not a trainer");
        }
        return user;
    }

    /**
     * Ensures the given member is actually assigned to this trainer before
     * allowing plan creation or progress access -- prevents a trainer from
     * viewing or modifying data for members that aren't theirs.
     */
    private User getAssignedMemberOrThrow(Long trainerId, Long memberId) {
        MemberProfile profile = memberProfileRepository.findByUser_UserId(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Member profile not found"));

        if (profile.getAssignedTrainer() == null
                || !profile.getAssignedTrainer().getUserId().equals(trainerId)) {
            throw new ResourceNotFoundException("This member is not assigned to you");
        }
        return profile.getUser();
    }

    private ProgressLogResponse toProgressLogResponse(ProgressLog p) {
        return ProgressLogResponse.builder()
                .progressId(p.getProgressId())
                .logDate(p.getLogDate())
                .weightKg(p.getWeightKg())
                .bodyFatPercent(p.getBodyFatPercent())
                .bmi(p.getBmi())
                .photoUrl(p.getPhotoUrl())
                .notes(p.getNotes())
                .build();
    }

    private AttendanceResponse toAttendanceResponse(Attendance a) {
        boolean isPresent = !"ABSENT".equalsIgnoreCase(a.getStatus()) && a.getCheckIn() != null;
        return AttendanceResponse.builder()
                .attendanceId(a.getAttendanceId())
                .memberId(a.getMember().getUserId())
                .memberName(a.getMember().getFullName())
                .sessionDate(a.getSessionDate())
                .checkIn(a.getCheckIn())
                .checkOut(a.getCheckOut())
                .status(a.getStatus() != null ? a.getStatus() : (isPresent ? "PRESENT" : "ABSENT"))
                .isPresent(isPresent)
                .build();
    }

    private WorkoutChallengeResponse toChallengeResponse(WorkoutChallenge c) {
        return WorkoutChallengeResponse.builder()
                .id(c.getId())
                .challengeDate(c.getChallengeDate())
                .title(c.getTitle())
                .exerciseName(c.getExerciseName())
                .category(c.getCategory())
                .difficulty(c.getDifficulty())
                .targetValue(c.getTargetValue())
                .unit(c.getUnit())
                .currentProgress(c.getCurrentProgress())
                .status(c.getStatus())
                .xpReward(c.getXpReward())
                .safetyTip(c.getSafetyTip())
                .acceptedAt(c.getAcceptedAt())
                .completedAt(c.getCompletedAt())
                .build();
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

    public List<WorkoutChallengeResponse> getAssignedMembersChallengeResults() {
        Long trainerId = currentTrainerId();
        return workoutChallengeService.getTrainerAssignedChallengeResults(trainerId);
    }
}
