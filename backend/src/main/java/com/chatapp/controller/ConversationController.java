package com.chatapp.controller;

import com.chatapp.dto.*;
import com.chatapp.security.UserPrincipal;
import com.chatapp.service.ConversationService;
import com.chatapp.service.MessageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/conversations")
@RequiredArgsConstructor
public class ConversationController {

    private final ConversationService conversationService;
    private final MessageService messageService;

    @PostMapping
    public ResponseEntity<ConversationDto> createConversation(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateConversationRequest request) {
        return ResponseEntity.ok(conversationService.createConversation(principal.getId(), request));
    }

    @GetMapping
    public ResponseEntity<List<ConversationDto>> getUserConversations(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(conversationService.getUserConversations(principal.getId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ConversationDto> getConversation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(conversationService.getConversation(id, principal.getId()));
    }

    @GetMapping("/{id}/messages")
    public ResponseEntity<Page<MessageDto>> getMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(messageService.getMessages(id, principal.getId(), page, size));
    }

    @PostMapping("/{id}/members")
    public ResponseEntity<ConversationDto> addMember(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AddMemberRequest request) {
        return ResponseEntity.ok(conversationService.addMember(id, principal.getId(), request.getUserId()));
    }

    @GetMapping("/{id}/members")
    public ResponseEntity<List<UserDto>> getMembers(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(conversationService.getMembers(id, principal.getId()));
    }
}
