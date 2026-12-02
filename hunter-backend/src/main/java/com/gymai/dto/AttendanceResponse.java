package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceResponse {
    private Long attendanceId;
    private Long memberId;
    private String memberName;
    private LocalDate sessionDate;
    private LocalTime checkIn;
    private LocalTime checkOut;
    private String status;
    private Boolean isPresent;
}
