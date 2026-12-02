package com.gymai.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "member_profiles")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "member_profile_id")
    private Long memberProfileId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Enumerated(EnumType.STRING)
    private Gender gender;

    @Column(name = "height_cm")
    private java.math.BigDecimal heightCm;

    @Column(name = "weight_kg")
    private java.math.BigDecimal weightKg;

    @Enumerated(EnumType.STRING)
    @Column(name = "activity_level")
    private ActivityLevel activityLevel;

    @Enumerated(EnumType.STRING)
    @Column(name = "fitness_goal")
    private FitnessGoal fitnessGoal;

    @Column(name = "medical_conditions", columnDefinition = "TEXT")
    private String medicalConditions;

    @Enumerated(EnumType.STRING)
    @Column(name = "dietary_preference", length = 30)
    @Builder.Default
    private DietaryPreference dietaryPreference = DietaryPreference.NON_VEGETARIAN;

    @Enumerated(EnumType.STRING)
    @Column(name = "assigned_ai_model", length = 30)
    @Builder.Default
    private RecommendationAlgorithm assignedAiModel = RecommendationAlgorithm.RULE_BASED;

    @Column(name = "ai_assistant_name", length = 50)
    @Builder.Default
    private String aiAssistantName = "Gym Buddy";

    @Column(name = "trainer_notes", columnDefinition = "TEXT")
    private String trainerNotes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_trainer_id")
    private User assignedTrainer;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}
