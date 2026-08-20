package com.gymai.repository;

import com.gymai.entity.Membership;
import com.gymai.entity.MembershipStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MembershipRepository extends JpaRepository<Membership, Long> {
    Optional<Membership> findTopByMember_UserIdOrderByCreatedAtDesc(Long memberId);
    long countByStatus(MembershipStatus status);
    List<Membership> findByMember_UserId(Long memberId);
}
