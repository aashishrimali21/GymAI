package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberProfileResponse {
    private LocalDate dateOfBirth;
    private String gender;
    private BigDecimal heightCm;
    private BigDecimal weightKg;
    private String activityLevel;
    private String fitnessGoal;
    private String medicalConditions;
    private String assignedTrainerName;
    private String dietaryPreference;
    private String aiAssistantName;
    private String assignedAiModel;
}
