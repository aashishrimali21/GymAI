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
public class MembershipPlanResponse {
    private Long planId;
    private String planName;
    private Integer durationDays;
    private BigDecimal price;
    private String description;
    private Boolean isActive;
}
