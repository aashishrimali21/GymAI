package com.gymai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ChatMessageRequest {

    @NotNull(message = "receiverId is required")
    private Long receiverId;

    @NotBlank(message = "message is required")
    private String message;
}
