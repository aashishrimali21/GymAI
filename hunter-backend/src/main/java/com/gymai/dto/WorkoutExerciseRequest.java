package com.gymai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class WorkoutExerciseRequest {

    @NotNull(message = "dayOfWeek is required")
    private String dayOfWeek;   // MON, TUE, WED, THU, FRI, SAT, SUN

    @NotBlank(message = "exerciseName is required")
    private String exerciseName;

    private Integer sets;
    private Integer reps;
    private Integer durationMinutes;
    private String notes;
}
