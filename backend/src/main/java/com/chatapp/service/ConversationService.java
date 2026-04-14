package com.chatapp.service;

import com.chatapp.dto.*;
import com.chatapp.model.*;
import com.chatapp.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final MessageRepository messageRepository;
    private final UserService userService;

    @Transactional
    public ConversationDto createConversation(Long creatorId, CreateConversationRequest request) {
        User creator = userService.getUserEntity(creatorId);

        if (request.getType() == ConversationType.PRIVATE) {
            if (request.getMemberIds().size() != 1) {
                throw new IllegalArgumentException("Private conversation requires exactly one other member");
            }
            Long otherUserId = request.getMemberIds().get(0);
            var existing = conversationRepository.findPrivateConversation(
                    ConversationType.PRIVATE, creatorId, otherUserId);
            if (existing.isPresent()) {
                return toDto(existing.get());
            }
        }

        Conversation conversation = Conversation.builder()
                .type(request.getType())
                .name(request.getName())
                .createdBy(creator)
                .build();
        conversation = conversationRepository.save(conversation);

        addMember(conversation, creator, MemberRole.ADMIN);
        for (Long memberId : request.getMemberIds()) {
            User member = userService.getUserEntity(memberId);
            addMember(conversation, member, MemberRole.MEMBER);
        }

        return toDto(conversationRepository.findById(conversation.getId()).orElseThrow());
    }

    @Transactional(readOnly = true)
    public List<ConversationDto> getUserConversations(Long userId) {
        return conversationRepository.findAllByUserId(userId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ConversationDto getConversation(Long conversationId, Long userId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new EntityNotFoundException("Conversation not found"));
        validateMembership(conversationId, userId);
        return toDto(conversation);
    }

    @Transactional
    public ConversationDto addMember(Long conversationId, Long requesterId, Long newUserId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new EntityNotFoundException("Conversation not found"));

        if (conversation.getType() != ConversationType.GROUP) {
            throw new IllegalArgumentException("Cannot add members to a private conversation");
        }
        validateMembership(conversationId, requesterId);

        if (memberRepository.existsByConversationIdAndUserId(conversationId, newUserId)) {
            throw new IllegalArgumentException("User is already a member");
        }

        User newUser = userService.getUserEntity(newUserId);
        addMember(conversation, newUser, MemberRole.MEMBER);
        return toDto(conversationRepository.findById(conversationId).orElseThrow());
    }

    @Transactional(readOnly = true)
    public List<UserDto> getMembers(Long conversationId, Long userId) {
        validateMembership(conversationId, userId);
        return memberRepository.findByConversationId(conversationId).stream()
                .map(m -> UserDto.from(m.getUser()))
                .toList();
    }

    public void validateMembership(Long conversationId, Long userId) {
        if (!memberRepository.existsByConversationIdAndUserId(conversationId, userId)) {
            throw new IllegalArgumentException("You are not a member of this conversation");
        }
    }

    private void addMember(Conversation conversation, User user, MemberRole role) {
        ConversationMember member = ConversationMember.builder()
                .conversation(conversation)
                .user(user)
                .role(role)
                .build();
        memberRepository.save(member);
    }

    private ConversationDto toDto(Conversation conversation) {
        List<UserDto> members = memberRepository.findByConversationId(conversation.getId()).stream()
                .map(m -> UserDto.from(m.getUser()))
                .toList();

        ConversationDto dto = ConversationDto.builder()
                .id(conversation.getId())
                .type(conversation.getType())
                .name(conversation.getName())
                .createdBy(conversation.getCreatedBy() != null ? UserDto.from(conversation.getCreatedBy()) : null)
                .members(members)
                .createdAt(conversation.getCreatedAt())
                .build();

        messageRepository.findLatestByConversationId(conversation.getId())
                .ifPresent(msg -> dto.setLastMessage(MessageDto.from(msg)));
        return dto;
    }
}
