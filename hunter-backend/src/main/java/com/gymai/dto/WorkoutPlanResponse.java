package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkoutPlanResponse {
    private Long workoutPlanId;
    private Long memberId;
    private String memberName;
    private String generatedBy;
    private String goal;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private List<WorkoutExerciseRequest> exercises;
}
