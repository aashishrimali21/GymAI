package com.gymai.dto;

import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkoutChallengeProgressRequest {

    @Min(value = 0, message = "Progress cannot be negative")
    private int progress;
}
