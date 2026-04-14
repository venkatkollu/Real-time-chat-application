package com.chatapp.websocket;

import com.chatapp.security.UserPrincipal;
import com.chatapp.service.PresenceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketEventListener {

    private final PresenceService presenceService;

    @EventListener
    public void handleWebSocketConnect(SessionConnectedEvent event) {
        UserPrincipal principal = extractPrincipal(event.getUser());
        if (principal != null) {
            presenceService.userConnected(principal.getId(), principal.getUsername());
            log.info("User connected: {}", principal.getUsername());
        }
    }

    @EventListener
    public void handleWebSocketDisconnect(SessionDisconnectEvent event) {
        UserPrincipal principal = extractPrincipal(event.getUser());
        if (principal != null) {
            presenceService.userDisconnected(principal.getId(), principal.getUsername());
            log.info("User disconnected: {}", principal.getUsername());
        }
    }

    private UserPrincipal extractPrincipal(java.security.Principal user) {
        if (user instanceof UsernamePasswordAuthenticationToken auth) {
            if (auth.getPrincipal() instanceof UserPrincipal up) {
                return up;
            }
        }
        return null;
    }
}
