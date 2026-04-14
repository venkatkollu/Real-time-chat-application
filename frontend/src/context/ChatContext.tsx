import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import type { Conversation, Message, PresenceEvent } from '../types';
import { conversationApi } from '../services/api';
import { wsService } from '../services/websocket';
import { useAuth } from './AuthContext';

interface ChatContextType {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Message[];
  onlineUsers: Set<number>;
  loading: boolean;
  setActiveConversation: (conv: Conversation | null) => void;
  loadConversations: () => Promise<void>;
  loadMessages: (conversationId: number) => Promise<void>;
  sendMessage: (content: string) => void;
  createConversation: (type: string, memberIds: number[], name?: string) => Promise<Conversation>;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversationState] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await conversationApi.list();
      setConversations(data);
    } catch (err) {
      console.error('Failed to load conversations', err);
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: number) => {
    setLoading(true);
    try {
      const { data } = await conversationApi.getMessages(conversationId);
      setMessages(data.content.reverse());
    } catch (err) {
      console.error('Failed to load messages', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const setActiveConversation = useCallback(
    (conv: Conversation | null) => {
      if (activeConversation) {
        wsService.unsubscribeFromConversation(activeConversation.id);
      }

      setActiveConversationState(conv);
      setMessages([]);

      if (conv) {
        loadMessages(conv.id);
        wsService.subscribeToConversation(conv.id, (message: Message) => {
          setMessages((prev) => [...prev, message]);
          setConversations((prev) =>
            prev.map((c) => (c.id === conv.id ? { ...c, lastMessage: message } : c))
          );
        });
      }
    },
    [activeConversation, loadMessages]
  );

  const sendMessage = useCallback(
    (content: string) => {
      if (!activeConversation) return;
      wsService.sendMessage(activeConversation.id, content);
    },
    [activeConversation]
  );

  const createConversation = useCallback(
    async (type: string, memberIds: number[], name?: string) => {
      const { data } = await conversationApi.create({ type, memberIds, name });
      setConversations((prev) => [data, ...prev]);
      return data;
    },
    []
  );

  useEffect(() => {
    if (isAuthenticated) {
      loadConversations();
      wsService.onPresence((event: PresenceEvent) => {
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          if (event.status === 'ONLINE') {
            next.add(event.userId);
          } else {
            next.delete(event.userId);
          }
          return next;
        });
      });
    }
  }, [isAuthenticated, loadConversations]);

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        messages,
        onlineUsers,
        loading,
        setActiveConversation,
        loadConversations,
        loadMessages,
        sendMessage,
        createConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within ChatProvider');
  return context;
}
