package com.gymai.dto;

import com.gymai.entity.RecommendationAlgorithm;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AssignAiModelRequest {
    @NotNull(message = "Algorithm is required")
    private RecommendationAlgorithm algorithm;
}