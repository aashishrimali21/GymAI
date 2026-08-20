package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainerSummaryResponse {
    private Long userId;
    private String fullName;
    private String email;
    private String phone;
    private Boolean isActive;
    private String specialization;
    private Integer experienceYears;
    private long assignedMemberCount;
}
