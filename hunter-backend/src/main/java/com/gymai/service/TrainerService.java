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

import java.util.List;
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

    // ---------- Assigned Members ----------

    public List<MemberSummaryResponse> getAssignedMembers() {
        Long trainerId = currentTrainerId();

        return memberProfileRepository.findByAssignedTrainer_UserId(trainerId).stream()
                .map(mp -> MemberSummaryResponse.builder()
                        .userId(mp.getUser().getUserId())
                        .fullName(mp.getUser().getFullName())
                        .email(mp.getUser().getEmail())
                        .phone(mp.getUser().getPhone())
                        .isActive(mp.getUser().getIsActive())
                        .isEmailVerified(mp.getUser().getIsEmailVerified())
                        .fitnessGoal(mp.getFitnessGoal() != null ? mp.getFitnessGoal().name() : null)
                        .assignedTrainerName(mp.getAssignedTrainer().getFullName())
                        .build())
                .collect(Collectors.toList());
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
        return dietPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(memberId).stream()
                .map(this::toDietPlanResponse)
                .collect(Collectors.toList());
    }

    // ---------- Progress Monitoring ----------

    public List<ProgressLogResponse> getMemberProgress(Long memberId) {
        Long trainerId = currentTrainerId();
        getAssignedMemberOrThrow(trainerId, memberId); // ensures trainer owns this member

        return progressLogRepository.findByMember_UserIdOrderByLogDateAsc(memberId).stream()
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

        if (request.getCheckIn() != null) attendance.setCheckIn(request.getCheckIn());
        if (request.getCheckOut() != null) attendance.setCheckOut(request.getCheckOut());
        attendance.setTrainer(trainer);

        attendanceRepository.save(attendance);

        return AttendanceResponse.builder()
                .attendanceId(attendance.getAttendanceId())
                .memberId(member.getUserId())
                .memberName(member.getFullName())
                .sessionDate(attendance.getSessionDate())
                .checkIn(attendance.getCheckIn())
                .checkOut(attendance.getCheckOut())
                .build();
    }

    public List<AttendanceResponse> getMemberAttendance(Long memberId) {
        return attendanceRepository.findByMember_UserIdOrderBySessionDateDesc(memberId).stream()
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
