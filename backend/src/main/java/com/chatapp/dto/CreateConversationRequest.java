package com.chatapp.dto;

import com.chatapp.model.ConversationType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class CreateConversationRequest {

    @NotNull(message = "Conversation type is required")
    private ConversationType type;

    private String name;

    @NotNull(message = "Member IDs are required")
    private List<Long> memberIds;
}
