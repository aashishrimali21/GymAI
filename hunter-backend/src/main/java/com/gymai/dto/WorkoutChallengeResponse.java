package com.gymai.dto;

import com.gymai.entity.ChallengeDifficulty;
import com.gymai.entity.ChallengeStatus;
import com.gymai.entity.ChallengeUnit;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkoutChallengeResponse {

    private Long id;
    private Long memberId;
    private String memberName;
    private String trainerName;
    private LocalDate challengeDate;
    private String title;
    private String exerciseName;
    private String category;
    private ChallengeDifficulty difficulty;
    private int targetValue;
    private int targetQuantity;
    private ChallengeUnit unit;
    private int currentProgress;
    private int completedQuantity;
    private Double completionPercentage;
    private int xpReward;
    private ChallengeStatus status;
    private String safetyTip;
    private LocalDateTime acceptedAt;
    private LocalDateTime completedAt;
    private LocalDateTime submittedAt;
    private Long totalUserXp;
    private Long completedChallengesCount;
}
