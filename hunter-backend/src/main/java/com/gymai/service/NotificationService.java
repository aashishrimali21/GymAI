package com.gymai.service;

import com.gymai.dto.NotificationResponse;
import com.gymai.dto.SendNotificationRequest;
import com.gymai.entity.Notification;
import com.gymai.entity.User;
import com.gymai.exception.ResourceNotFoundException;
import com.gymai.repository.NotificationRepository;
import com.gymai.repository.UserRepository;
import com.gymai.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    private Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        CustomUserDetails principal = (CustomUserDetails) auth.getPrincipal();
        return principal.getUserId();
    }

    public List<NotificationResponse> getMyNotifications() {
        return notificationRepository.findByUser_UserIdOrderByCreatedAtDesc(currentUserId()).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public long getUnreadCount() {
        return notificationRepository.countByUser_UserIdAndIsReadFalse(currentUserId());
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        n.setIsRead(true);
        notificationRepository.save(n);
        return toResponse(n);
    }

    @Transactional
    public NotificationResponse sendNotification(SendNotificationRequest request) {
        User recipient = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Recipient not found"));

        Notification n = Notification.builder()
                .user(recipient)
                .title(request.getTitle())
                .message(request.getMessage())
                .isRead(false)
                .build();

        notificationRepository.save(n);
        return toResponse(n);
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .notificationId(n.getNotificationId())
                .title(n.getTitle())
                .message(n.getMessage())
                .isRead(n.getIsRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
