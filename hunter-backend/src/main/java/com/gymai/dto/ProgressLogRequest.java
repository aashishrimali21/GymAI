package com.gymai.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ProgressLogRequest {

    @NotNull(message = "logDate is required")
    private LocalDate logDate;

    @NotNull(message = "weightKg is required")
    private BigDecimal weightKg;

    private BigDecimal bodyFatPercent;  // optional; can be auto-estimated
    private String photoUrl;
    private String notes;
}
