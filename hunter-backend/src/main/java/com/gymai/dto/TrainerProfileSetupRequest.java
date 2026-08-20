package com.gymai.dto;

import lombok.Data;

@Data
public class TrainerProfileSetupRequest {
    private String specialization;
    private Integer experienceYears;
    private String bio;
}
