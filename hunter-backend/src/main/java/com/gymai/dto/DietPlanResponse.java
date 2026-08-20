package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DietPlanResponse {
    private Long dietPlanId;
    private Long memberId;
    private String memberName;
    private String generatedBy;
    private BigDecimal totalCalories;
    private BigDecimal totalProteinG;
    private Integer waterIntakeMl;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private List<DietMealRequest> meals;
}
