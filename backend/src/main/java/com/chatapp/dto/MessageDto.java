package com.chatapp.dto;

import com.chatapp.model.Message;
import com.chatapp.model.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
@AllArgsConstructor
public class MessageDto {
    private Long id;
    private Long conversationId;
    private UserDto sender;
    private String content;
    private MessageType type;
    private Instant createdAt;

    public static MessageDto from(Message message) {
        return MessageDto.builder()
                .id(message.getId())
                .conversationId(message.getConversation().getId())
                .sender(UserDto.from(message.getSender()))
                .content(message.getContent())
                .type(message.getType())
                .createdAt(message.getCreatedAt())
                .build();
    }
}
