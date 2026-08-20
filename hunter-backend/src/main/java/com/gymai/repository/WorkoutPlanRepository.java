package com.gymai.repository;

import com.gymai.entity.WorkoutPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WorkoutPlanRepository extends JpaRepository<WorkoutPlan, Long> {
    List<WorkoutPlan> findByMember_UserIdOrderByCreatedAtDesc(Long memberId);
    Optional<WorkoutPlan> findTopByMember_UserIdAndIsActiveTrueOrderByCreatedAtDesc(Long memberId);
    List<WorkoutPlan> findByTrainer_UserId(Long trainerId);
}
