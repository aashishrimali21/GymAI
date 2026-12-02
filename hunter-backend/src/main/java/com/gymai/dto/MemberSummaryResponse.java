package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberSummaryResponse {
    private Long userId;
    private String fullName;
    private String email;
    private String phone;
    private Boolean isActive;
    private Boolean isEmailVerified;
    private String fitnessGoal;          // nullable if profile not yet set up
    private String assignedTrainerName;  // nullable
    private String membershipStatus;     // nullable if never subscribed
    private String membershipPlanName;   // nullable
    private String assignedAiModel;      // RULE_BASED, DECISION_TREE, RANDOM_FOREST
    private String dietaryPreference;    // VEGETARIAN, NON_VEGETARIAN, etc.
    private String trainerNotes;
    private Boolean isPresentToday;
}
