package com.chatapp.dto;

import com.chatapp.model.Conversation;
import com.chatapp.model.ConversationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class ConversationDto {
    private Long id;
    private ConversationType type;
    private String name;
    private UserDto createdBy;
    private List<UserDto> members;
    private MessageDto lastMessage;
    private Instant createdAt;

    public static ConversationDto from(Conversation conversation) {
        return ConversationDto.builder()
                .id(conversation.getId())
                .type(conversation.getType())
                .name(conversation.getName())
                .createdBy(conversation.getCreatedBy() != null ? UserDto.from(conversation.getCreatedBy()) : null)
                .members(conversation.getMembers().stream()
                        .map(m -> UserDto.from(m.getUser()))
                        .toList())
                .createdAt(conversation.getCreatedAt())
                .build();
    }
}
