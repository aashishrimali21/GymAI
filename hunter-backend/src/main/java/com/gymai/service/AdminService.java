package com.gymai.service;

import com.gymai.dto.*;
import com.gymai.entity.*;
import com.gymai.exception.EmailAlreadyExistsException;
import com.gymai.exception.ResourceNotFoundException;
import com.gymai.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Business logic for the Admin module: dashboard analytics, member
 * management, trainer management, and membership plan CRUD.
 */
@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final TrainerProfileRepository trainerProfileRepository;
    private final MembershipRepository membershipRepository;
    private final MembershipPlanRepository membershipPlanRepository;
    private final PasswordEncoder passwordEncoder;
    private final WorkoutChallengeService workoutChallengeService;

    // ---------- Dashboard ----------

    public DashboardStatsResponse getDashboardStats() {
        return DashboardStatsResponse.builder()
                .totalMembers(userRepository.countByRole(Role.MEMBER))
                .activeMembers(userRepository.countByRoleAndIsActiveTrue(Role.MEMBER))
                .totalTrainers(userRepository.countByRole(Role.TRAINER))
                .activeMemberships(membershipRepository.countByStatus(MembershipStatus.ACTIVE))
                .expiredMemberships(membershipRepository.countByStatus(MembershipStatus.EXPIRED))
                .totalMembershipPlans(membershipPlanRepository.count())
                .build();
    }

    // ---------- Members ----------

    public PagedResponse<MemberSummaryResponse> getAllMembers(Pageable pageable) {
        Page<User> page = userRepository.findByRole(Role.MEMBER, pageable);

        List<MemberSummaryResponse> content = page.getContent().stream()
                .map(this::toMemberSummary)
                .collect(Collectors.toList());

        return PagedResponse.<MemberSummaryResponse>builder()
                .content(content)
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    public MemberSummaryResponse getMemberById(Long userId) {
        User user = getUserWithRole(userId, Role.MEMBER);
        return toMemberSummary(user);
    }

    @Transactional
    public ApiResponse updateMemberStatus(Long userId, boolean isActive) {
        User user = getUserWithRole(userId, Role.MEMBER);
        user.setIsActive(isActive);
        userRepository.save(user);
        return ApiResponse.builder()
                .success(true)
                .message("Member account " + (isActive ? "activated" : "deactivated") + " successfully")
                .build();
    }

    @Transactional
    public ApiResponse assignTrainerToMember(Long memberId, Long trainerId) {
        User member = getUserWithRole(memberId, Role.MEMBER);
        User trainer = getUserWithRole(trainerId, Role.TRAINER);

        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Member has not completed their fitness profile yet"));

        profile.setAssignedTrainer(trainer);
        memberProfileRepository.save(profile);

        return ApiResponse.builder()
                .success(true)
                .message("Trainer '" + trainer.getFullName() + "' assigned to member '" + member.getFullName() + "'")
                .build();
    }

    // ---------- Trainers ----------

    public PagedResponse<TrainerSummaryResponse> getAllTrainers(Pageable pageable) {
        Page<User> page = userRepository.findByRole(Role.TRAINER, pageable);

        List<TrainerSummaryResponse> content = page.getContent().stream()
                .map(this::toTrainerSummary)
                .collect(Collectors.toList());

        return PagedResponse.<TrainerSummaryResponse>builder()
                .content(content)
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    @Transactional
    public TrainerSummaryResponse createTrainer(CreateTrainerRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException("An account with email '" + request.getEmail() + "' already exists.");
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(Role.TRAINER)
                .isEmailVerified(true)
                .isActive(true)
                .build();

        User savedUser = userRepository.save(user);

        TrainerProfile profile = TrainerProfile.builder()
                .user(savedUser)
                .specialization(request.getSpecialization())
                .experienceYears(request.getExperienceYears())
                .bio(request.getBio())
                .build();
        trainerProfileRepository.save(profile);

        return toTrainerSummary(savedUser);
    }

    @Transactional
    public ApiResponse updateTrainerStatus(Long userId, boolean isActive) {
        User user = getUserWithRole(userId, Role.TRAINER);
        user.setIsActive(isActive);
        userRepository.save(user);
        return ApiResponse.builder()
                .success(true)
                .message("Trainer account " + (isActive ? "activated" : "deactivated") + " successfully")
                .build();
    }

    // ---------- Membership Plans ----------

    public List<MembershipPlanResponse> getAllMembershipPlans() {
        return membershipPlanRepository.findAll().stream()
                .map(this::toPlanResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public MembershipPlanResponse createMembershipPlan(MembershipPlanRequest request) {
        MembershipPlan plan = MembershipPlan.builder()
                .planName(request.getPlanName())
                .durationDays(request.getDurationDays())
                .price(request.getPrice())
                .description(request.getDescription())
                .isActive(true)
                .build();
        membershipPlanRepository.save(plan);
        return toPlanResponse(plan);
    }

    @Transactional
    public MembershipPlanResponse updateMembershipPlan(Long planId, MembershipPlanRequest request) {
        MembershipPlan plan = membershipPlanRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Membership plan not found with id: " + planId));

        plan.setPlanName(request.getPlanName());
        plan.setDurationDays(request.getDurationDays());
        plan.setPrice(request.getPrice());
        plan.setDescription(request.getDescription());
        membershipPlanRepository.save(plan);
        return toPlanResponse(plan);
    }

    @Transactional
    public ApiResponse deactivateMembershipPlan(Long planId) {
        MembershipPlan plan = membershipPlanRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Membership plan not found with id: " + planId));
        plan.setIsActive(false);
        membershipPlanRepository.save(plan);
        return ApiResponse.builder()
                .success(true)
                .message("Membership plan deactivated successfully")
                .build();
    }

    // ---------- AI Model Management ----------

    public java.util.List<java.util.Map<String, Object>> getAvailableAiModels() {
        return java.util.List.of(
                java.util.Map.of(
                        "id", "RULE_BASED",
                        "name", "Rule-Based Expert Engine",
                        "description", "Deterministic clinical & biomechanical rules tailored for reliable, fast baseline fitness recommendations.",
                        "type", "Expert System",
                        "status", "ACTIVE"
                ),
                java.util.Map.of(
                        "id", "DECISION_TREE",
                        "name", "Decision Tree Classifier",
                        "description", "Interpretable hierarchical decision trees trained on member BMI, goals, and training age.",
                        "type", "Supervised ML",
                        "status", "ACTIVE"
                ),
                java.util.Map.of(
                        "id", "RANDOM_FOREST",
                        "name", "Random Forest Ensemble",
                        "description", "Multi-tree bagged ensemble model optimizing split volume, metabolic balance, and progressive overload.",
                        "type", "Ensemble ML",
                        "status", "ACTIVE"
                )
        );
    }

    @Transactional
    public ApiResponse assignAiModelToMember(Long memberId, RecommendationAlgorithm algorithm) {
        User member = getUserWithRole(memberId, Role.MEMBER);
        MemberProfile profile = memberProfileRepository.findByUser_UserId(member.getUserId())
                .orElse(MemberProfile.builder().user(member).build());

        profile.setAssignedAiModel(algorithm);
        memberProfileRepository.save(profile);

        return ApiResponse.builder()
                .success(true)
                .message("AI Model '" + algorithm.name() + "' assigned to member '" + member.getFullName() + "' successfully")
                .build();
    }

    // ---------- Helpers ----------

    private User getUserWithRole(Long userId, Role expectedRole) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        if (user.getRole() != expectedRole) {
            throw new ResourceNotFoundException(
                    expectedRole.name() + " not found with id: " + userId);
        }
        return user;
    }

    private MemberSummaryResponse toMemberSummary(User user) {
        MemberProfile profile = memberProfileRepository.findByUser_UserId(user.getUserId()).orElse(null);
        Membership latestMembership = membershipRepository
                .findTopByMember_UserIdOrderByCreatedAtDesc(user.getUserId()).orElse(null);

        return MemberSummaryResponse.builder()
                .userId(user.getUserId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .isActive(user.getIsActive())
                .isEmailVerified(user.getIsEmailVerified())
                .fitnessGoal(profile != null && profile.getFitnessGoal() != null
                        ? profile.getFitnessGoal().name() : null)
                .assignedTrainerName(profile != null && profile.getAssignedTrainer() != null
                        ? profile.getAssignedTrainer().getFullName() : null)
                .assignedAiModel(profile != null && profile.getAssignedAiModel() != null
                        ? profile.getAssignedAiModel().name() : RecommendationAlgorithm.RULE_BASED.name())
                .dietaryPreference(profile != null && profile.getDietaryPreference() != null
                        ? profile.getDietaryPreference().name() : DietaryPreference.NON_VEGETARIAN.name())
                .membershipStatus(latestMembership != null ? latestMembership.getStatus().name() : null)
                .membershipPlanName(latestMembership != null ? latestMembership.getPlan().getPlanName() : null)
                .build();
    }

    private TrainerSummaryResponse toTrainerSummary(User user) {
        TrainerProfile profile = trainerProfileRepository.findByUser_UserId(user.getUserId()).orElse(null);
        long assignedCount = memberProfileRepository.countByAssignedTrainer_UserId(user.getUserId());

        return TrainerSummaryResponse.builder()
                .userId(user.getUserId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .isActive(user.getIsActive())
                .specialization(profile != null ? profile.getSpecialization() : null)
                .experienceYears(profile != null ? profile.getExperienceYears() : null)
                .assignedMemberCount(assignedCount)
                .build();
    }

    private MembershipPlanResponse toPlanResponse(MembershipPlan plan) {
        return MembershipPlanResponse.builder()
                .planId(plan.getPlanId())
                .planName(plan.getPlanName())
                .durationDays(plan.getDurationDays())
                .price(plan.getPrice())
                .description(plan.getDescription())
                .isActive(plan.getIsActive())
                .build();
    }

    public List<WorkoutChallengeResponse> getAllChallengeResults() {
        return workoutChallengeService.getAdminAllChallengeResults();
    }
}
