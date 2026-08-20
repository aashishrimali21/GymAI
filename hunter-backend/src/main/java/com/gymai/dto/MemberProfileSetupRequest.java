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
    private BigDecimal heightCm;

    @NotNull(message = "weightKg is required")
    private BigDecimal weightKg;

    @NotNull(message = "activityLevel is required")
    private String activityLevel;       // SEDENTARY, LIGHT, MODERATE, ACTIVE, VERY_ACTIVE

    @NotNull(message = "fitnessGoal is required")
    private String fitnessGoal;         // WEIGHT_LOSS, WEIGHT_GAIN, MUSCLE_GAIN, MAINTENANCE, ENDURANCE

    private String medicalConditions;
}
