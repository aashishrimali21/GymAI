package com.gymai.repository;

import com.gymai.entity.MemberProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemberProfileRepository extends JpaRepository<MemberProfile, Long> {
    Optional<MemberProfile> findByUser_UserId(Long userId);

    long countByAssignedTrainer_UserId(Long trainerId);

    List<MemberProfile> findByAssignedTrainer_UserId(Long trainerId);
}
