export interface User {
  id: number;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  status: 'ONLINE' | 'OFFLINE' | 'AWAY';
  lastSeen?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
}

export interface Conversation {
  id: number;
  type: 'PRIVATE' | 'GROUP';
  name?: string;
  createdBy: User;
  members: User[];
  lastMessage?: Message;
  createdAt: string;
}

export interface Message {
  id: number;
  conversationId: number;
  sender: User;
  content: string;
  type: 'TEXT' | 'IMAGE' | 'SYSTEM';
  createdAt: string;
}

export interface PresenceEvent {
  userId: number;
  username: string;
  status: 'ONLINE' | 'OFFLINE';
  timestamp: string;
}

export interface TypingNotification {
  conversationId: number;
  userId: number;
  username: string;
  typing: boolean;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  last: boolean;
}
