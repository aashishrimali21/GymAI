package com.gymai.repository;

import com.gymai.entity.DietPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DietPlanRepository extends JpaRepository<DietPlan, Long> {
    List<DietPlan> findByMember_UserIdOrderByCreatedAtDesc(Long memberId);
    Optional<DietPlan> findTopByMember_UserIdAndIsActiveTrueOrderByCreatedAtDesc(Long memberId);
    List<DietPlan> findByTrainer_UserId(Long trainerId);
}
