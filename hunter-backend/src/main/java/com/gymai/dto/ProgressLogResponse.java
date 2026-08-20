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
public class ProgressLogResponse {
    private Long progressId;
    private LocalDate logDate;
    private BigDecimal weightKg;
    private BigDecimal bodyFatPercent;
    private BigDecimal bmi;
    private String photoUrl;
    private String notes;
}
