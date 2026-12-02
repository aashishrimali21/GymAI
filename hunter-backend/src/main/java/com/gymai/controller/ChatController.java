package com.gymai.controller;

import com.gymai.dto.ChatMessageRequest;
import com.gymai.dto.ChatMessageResponse;
import com.gymai.service.ChatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST-based chat between Trainer and Member (or Admin, for support).
 * Poll GET /conversation/{otherUserId} for new messages; a WebSocket
 * upgrade can be added later without changing persistence.
 */
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@Tag(name = "Chat", description = "Trainer <-> Member messaging")
public class ChatController {

    private final ChatService chatService;

    @Operation(summary = "Send a chat message")
    @PostMapping("/send")
    public ResponseEntity<ChatMessageResponse> sendMessage(@Valid @RequestBody ChatMessageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(chatService.sendMessage(request));
    }

    @Operation(summary = "Get the full conversation with another user")
    @GetMapping("/conversation/{otherUserId}")
    public ResponseEntity<List<ChatMessageResponse>> getConversation(@PathVariable("otherUserId") Long otherUserId) {
        return ResponseEntity.ok(chatService.getConversation(otherUserId));
    }

    @Operation(summary = "Get unread message count")
    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        return ResponseEntity.ok(Map.of("unreadCount", chatService.getUnreadCount()));
    }
}
