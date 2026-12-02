package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Payload shape expected by the Python AI service's
 * /recommend/workout and /recommend/diet endpoints.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiServiceRequestPayload {
    private Integer age;
    private String gender;
    private Double height_cm;
    private Double weight_kg;
    private String activity_level;
    private String fitness_goal;
    private String algorithm;
    private String dietary_preference;
}
