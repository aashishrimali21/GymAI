package com.gymai.repository;

import com.gymai.entity.AiRecommendationLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiRecommendationLogRepository extends JpaRepository<AiRecommendationLog, Long> {
    List<AiRecommendationLog> findByMember_UserIdOrderByCreatedAtDesc(Long memberId);
}
