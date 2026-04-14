package com.chatapp.service;

import com.chatapp.dto.PresenceEvent;
import com.chatapp.model.UserStatus;
import com.chatapp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class PresenceService {

    private static final String ONLINE_USERS_KEY = "online_users";

    private final StringRedisTemplate redisTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final UserRepository userRepository;

    public void userConnected(Long userId, String username) {
        redisTemplate.opsForSet().add(ONLINE_USERS_KEY, userId.toString());

        userRepository.findById(userId).ifPresent(user -> {
            user.setStatus(UserStatus.ONLINE);
            userRepository.save(user);
        });

        broadcastPresence(userId, username, UserStatus.ONLINE);
        log.info("User {} is now ONLINE", username);
    }

    @Transactional
    public void userDisconnected(Long userId, String username) {
        redisTemplate.opsForSet().remove(ONLINE_USERS_KEY, userId.toString());

        userRepository.findById(userId).ifPresent(user -> {
            user.setStatus(UserStatus.OFFLINE);
            user.setLastSeen(Instant.now());
            userRepository.save(user);
        });

        broadcastPresence(userId, username, UserStatus.OFFLINE);
        log.info("User {} is now OFFLINE", username);
    }

    public Set<String> getOnlineUserIds() {
        return redisTemplate.opsForSet().members(ONLINE_USERS_KEY);
    }

    public boolean isUserOnline(Long userId) {
        return Boolean.TRUE.equals(
                redisTemplate.opsForSet().isMember(ONLINE_USERS_KEY, userId.toString()));
    }

    private void broadcastPresence(Long userId, String username, UserStatus status) {
        PresenceEvent event = PresenceEvent.builder()
                .userId(userId)
                .username(username)
                .status(status)
                .timestamp(Instant.now())
                .build();
        messagingTemplate.convertAndSend("/topic/presence", event);
    }
}
