package com.chatapp.service;

import com.chatapp.dto.MessageDto;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class RedisMessagePublisher {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public void publishMessage(MessageDto message) {
        try {
            String json = objectMapper.writeValueAsString(message);
            String channel = "chat:" + message.getConversationId();
            redisTemplate.convertAndSend(channel, json);
            log.debug("Published message to Redis channel: {}", channel);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize message for Redis", e);
        }
    }
}
