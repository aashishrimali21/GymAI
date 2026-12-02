package com.gymai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiAssistantQueryRequest {

    @NotBlank(message = "Query cannot be blank")
    private String query;

    private String language; // "AUTO", "EN", "HI", "GU", "HINGLISH"

    public AiAssistantQueryRequest(String query) {
        this.query = query;
        this.language = "AUTO";
    }
}