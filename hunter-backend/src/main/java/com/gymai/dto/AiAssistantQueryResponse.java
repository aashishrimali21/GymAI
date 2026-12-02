package com.gymai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiAssistantQueryResponse {
    private String query;
    private String response;
    private String provider;
    private List<String> keyTopics;
    private String timestamp;
    private String language;
    private String imageUrl;
    private String imageTitle;
    private String imageType;
}