package com.gymai.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class AttendanceMarkRequest {

    @NotNull(message = "memberId is required")
    private Long memberId;

    @NotNull(message = "sessionDate is required")
    private LocalDate sessionDate;

    private LocalTime checkIn;
    private LocalTime checkOut;
    private String status; // PRESENT, ABSENT
}
