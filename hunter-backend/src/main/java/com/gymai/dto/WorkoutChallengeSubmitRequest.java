package com.gymai.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkoutChallengeSubmitRequest {

    @NotNull(message = "Completed quantity is required")
    @Min(value = 0, message = "Completed quantity cannot be negative")
    private Integer completedQuantity;
}
