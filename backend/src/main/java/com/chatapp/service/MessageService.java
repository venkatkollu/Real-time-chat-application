package com.chatapp.service;

import com.chatapp.dto.MessageDto;
import com.chatapp.model.*;
import com.chatapp.repository.ConversationRepository;
import com.chatapp.repository.MessageRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;
    private final ConversationService conversationService;
    private final UserService userService;

    @Transactional
    public MessageDto sendMessage(Long senderId, Long conversationId, String content) {
        conversationService.validateMembership(conversationId, senderId);

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new EntityNotFoundException("Conversation not found"));
        User sender = userService.getUserEntity(senderId);

        Message message = Message.builder()
                .conversation(conversation)
                .sender(sender)
                .content(content)
                .type(MessageType.TEXT)
                .build();

        message = messageRepository.save(message);
        return MessageDto.from(message);
    }

    @Transactional(readOnly = true)
    public Page<MessageDto> getMessages(Long conversationId, Long userId, int page, int size) {
        conversationService.validateMembership(conversationId, userId);
        return messageRepository.findByConversationIdOrderByCreatedAtDesc(conversationId, PageRequest.of(page, size))
                .map(MessageDto::from);
    }
}
