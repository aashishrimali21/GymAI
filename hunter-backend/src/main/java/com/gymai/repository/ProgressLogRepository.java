package com.gymai.repository;

import com.gymai.entity.ProgressLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProgressLogRepository extends JpaRepository<ProgressLog, Long> {
    List<ProgressLog> findByMember_UserIdOrderByLogDateAsc(Long memberId);
}
