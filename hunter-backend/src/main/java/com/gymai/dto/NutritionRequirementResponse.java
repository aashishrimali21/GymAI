package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NutritionRequirementResponse {
    private BigDecimal bmr;                 // Basal Metabolic Rate (kcal/day)
    private BigDecimal maintenanceCalories;  // TDEE (kcal/day)
    private BigDecimal goalAdjustedCalories; // adjusted for fitness goal
    private BigDecimal proteinGrams;         // daily protein target
    private Integer waterIntakeMl;           // daily water target
}
