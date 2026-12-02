package com.gymai.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class MemberProfileSetupRequest {

    @NotNull(message = "dateOfBirth is required")
    private LocalDate dateOfBirth;

    @NotNull(message = "gender is required")
    private String gender;              // MALE, FEMALE, OTHER

    @NotNull(message = "heightCm is required")
    @jakarta.validation.constraints.DecimalMin(value = "100.0", message = "Height must be at least 100 cm")
    @jakarta.validation.constraints.DecimalMax(value = "250.0", message = "Height must not exceed 250 cm")
    private BigDecimal heightCm;

    @NotNull(message = "weightKg is required")
    @jakarta.validation.constraints.DecimalMin(value = "30.0", message = "Weight must be at least 30 kg")
    @jakarta.validation.constraints.DecimalMax(value = "300.0", message = "Weight must not exceed 300 kg")
    private BigDecimal weightKg;

    @NotNull(message = "activityLevel is required")
    private String activityLevel;       // SEDENTARY, LIGHT, MODERATE, ACTIVE, VERY_ACTIVE

    @NotNull(message = "fitnessGoal is required")
    private String fitnessGoal;         // WEIGHT_LOSS, WEIGHT_GAIN, MUSCLE_GAIN, MAINTENANCE, ENDURANCE

    private String medicalConditions;

    private String dietaryPreference;   // VEGETARIAN, NON_VEGETARIAN, VEGAN, EGGETARIAN

    private String aiAssistantName;
}
