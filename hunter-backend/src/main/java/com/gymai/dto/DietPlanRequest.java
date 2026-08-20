package com.gymai.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class DietPlanRequest {

    @NotNull(message = "memberId is required")
    private Long memberId;

    private BigDecimal totalCalories;
    private BigDecimal totalProteinG;
    private Integer waterIntakeMl;

    @NotEmpty(message = "At least one meal is required")
    @Valid
    private List<DietMealRequest> meals;
}
