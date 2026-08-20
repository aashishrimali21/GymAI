package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * Response shape returned by the Python AI service.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AiServiceResponsePayload {
    private String algorithm;
    private String label;
    private double execution_time_ms;
    private List<Map<String, Object>> plan;
}
