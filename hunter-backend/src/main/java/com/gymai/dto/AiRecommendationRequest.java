package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AiRecommendationRequest {
    private String algorithm; // RULE_BASED, DECISION_TREE, RANDOM_FOREST
}
