package com.chatapp.controller;

import com.chatapp.dto.ChatMessageDto;
import com.chatapp.dto.MessageDto;
import com.chatapp.dto.TypingNotification;
import com.chatapp.security.UserPrincipal;
import com.chatapp.service.MessageService;
import com.chatapp.service.RedisMessagePublisher;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
public class ChatWebSocketController {

    private final MessageService messageService;
    private final RedisMessagePublisher redisPublisher;
    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload ChatMessageDto chatMessage, Principal principal) {
        UserPrincipal user = extractPrincipal(principal);
        MessageDto saved = messageService.sendMessage(
                user.getId(), chatMessage.getConversationId(), chatMessage.getContent());

        redisPublisher.publishMessage(saved);
    }

    @MessageMapping("/chat.typing")
    public void typing(@Payload TypingNotification notification, Principal principal) {
        UserPrincipal user = extractPrincipal(principal);
        notification.setUserId(user.getId());
        notification.setUsername(user.getUsername());

        messagingTemplate.convertAndSend(
                "/topic/conversation." + notification.getConversationId() + ".typing",
                notification);
    }

    private UserPrincipal extractPrincipal(Principal principal) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth) {
            return (UserPrincipal) auth.getPrincipal();
        }
        throw new IllegalStateException("Invalid authentication");
    }
}
