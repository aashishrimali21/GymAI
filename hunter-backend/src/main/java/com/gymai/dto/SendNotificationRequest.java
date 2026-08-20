package com.gymai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SendNotificationRequest {

    @NotNull(message = "userId is required")
    private Long userId;

    private String title;

    @NotBlank(message = "message is required")
    private String message;
}
