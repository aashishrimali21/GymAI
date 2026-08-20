package com.gymai.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class WorkoutPlanRequest {

    @NotNull(message = "memberId is required")
    private Long memberId;

    private String goal;

    @NotEmpty(message = "At least one exercise is required")
    @Valid
    private List<WorkoutExerciseRequest> exercises;
}
