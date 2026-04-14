package com.chatapp.service;

import com.chatapp.dto.MessageDto;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class RedisMessageSubscriber implements MessageListener {

    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            String json = new String(message.getBody());
            MessageDto messageDto = objectMapper.readValue(json, MessageDto.class);

            String destination = "/topic/conversation." + messageDto.getConversationId();
            messagingTemplate.convertAndSend(destination, messageDto);
            log.debug("Forwarded Redis message to WebSocket: {}", destination);
        } catch (Exception e) {
            log.error("Failed to process Redis message", e);
        }
    }
}
