package com.gymai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class DietMealRequest {

    @NotNull(message = "mealType is required")
    private String mealType;   // BREAKFAST, LUNCH, DINNER, SNACK

    @NotBlank(message = "foodItem is required")
    private String foodItem;

    private BigDecimal calories;
    private BigDecimal proteinG;
    private BigDecimal carbsG;
    private BigDecimal fatsG;
}
