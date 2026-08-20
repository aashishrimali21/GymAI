package com.gymai.repository;

import com.gymai.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    @org.springframework.data.jpa.repository.Query(
        "SELECT m FROM ChatMessage m WHERE " +
        "(m.sender.userId = :userA AND m.receiver.userId = :userB) OR " +
        "(m.sender.userId = :userB AND m.receiver.userId = :userA) " +
        "ORDER BY m.sentAt ASC"
    )
    List<ChatMessage> findConversation(Long userA, Long userB);

    long countByReceiver_UserIdAndIsReadFalse(Long receiverId);
}
