package com.gymai.dto;

import lombok.Data;

@Data
public class AiRecommendationRequest {
    private String algorithm; // RULE_BASED, DECISION_TREE, RANDOM_FOREST
}
