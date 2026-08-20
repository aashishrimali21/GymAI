package com.gymai.service;

import com.gymai.dto.ChatMessageRequest;
import com.gymai.dto.ChatMessageResponse;
import com.gymai.entity.ChatMessage;
import com.gymai.entity.User;
import com.gymai.exception.ResourceNotFoundException;
import com.gymai.repository.ChatMessageRepository;
import com.gymai.repository.UserRepository;
import com.gymai.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Simple REST-based chat (poll for new messages). A WebSocket/STOMP
 * upgrade can replace this later for real-time delivery without
 * changing the persistence model.
 */
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;

    private Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        CustomUserDetails principal = (CustomUserDetails) auth.getPrincipal();
        return principal.getUserId();
    }

    @Transactional
    public ChatMessageResponse sendMessage(ChatMessageRequest request) {
        User sender = userRepository.findById(currentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Sender not found"));
        User receiver = userRepository.findById(request.getReceiverId())
                .orElseThrow(() -> new ResourceNotFoundException("Receiver not found"));

        ChatMessage message = ChatMessage.builder()
                .sender(sender)
                .receiver(receiver)
                .message(request.getMessage())
                .isRead(false)
                .build();

        chatMessageRepository.save(message);
        return toResponse(message);
    }

    public List<ChatMessageResponse> getConversation(Long otherUserId) {
        Long currentUserId = currentUserId();
        return chatMessageRepository.findConversation(currentUserId, otherUserId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public long getUnreadCount() {
        return chatMessageRepository.countByReceiver_UserIdAndIsReadFalse(currentUserId());
    }

    private ChatMessageResponse toResponse(ChatMessage m) {
        return ChatMessageResponse.builder()
                .messageId(m.getMessageId())
                .senderId(m.getSender().getUserId())
                .senderName(m.getSender().getFullName())
                .receiverId(m.getReceiver().getUserId())
                .message(m.getMessage())
                .isRead(m.getIsRead())
                .sentAt(m.getSentAt())
                .build();
    }
}
