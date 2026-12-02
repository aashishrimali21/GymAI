package com.gymai.repository;

import com.gymai.entity.ChallengeStatus;
import com.gymai.entity.WorkoutChallenge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface WorkoutChallengeRepository extends JpaRepository<WorkoutChallenge, Long> {

    Optional<WorkoutChallenge> findByUser_UserIdAndChallengeDate(Long userId, LocalDate date);

    List<WorkoutChallenge> findTop10ByUser_UserIdOrderByChallengeDateDesc(Long userId);

    List<WorkoutChallenge> findByUser_UserIdAndStatus(Long userId, ChallengeStatus status);

    Long countByUser_UserIdAndStatus(Long userId, ChallengeStatus status);

    @Query("SELECT c FROM WorkoutChallenge c WHERE c.user.userId IN :userIds ORDER BY c.challengeDate DESC, c.createdAt DESC")
    List<WorkoutChallenge> findByUser_UserIdInOrderByChallengeDateDescCreatedAtDesc(@Param("userIds") List<Long> userIds);

    List<WorkoutChallenge> findAllByOrderByChallengeDateDescCreatedAtDesc();

    @Query("SELECT COALESCE(SUM(CASE WHEN c.status = 'COMPLETED' THEN c.xpReward WHEN c.status = 'PARTIALLY_COMPLETED' THEN (c.xpReward * c.currentProgress / c.targetValue) ELSE 0 END), 0) FROM WorkoutChallenge c WHERE c.user.userId = :userId")
    Long calculateTotalEarnedXp(@Param("userId") Long userId);
}
