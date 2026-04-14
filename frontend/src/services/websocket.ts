import { Client, type IMessage } from '@stomp/stompjs';
import type { Message, PresenceEvent, TypingNotification } from '../types';

type MessageHandler = (message: Message) => void;
type PresenceHandler = (event: PresenceEvent) => void;
type TypingHandler = (notification: TypingNotification) => void;

class WebSocketService {
  private client: Client | null = null;
  private messageHandlers = new Map<number, MessageHandler>();
  private presenceHandlers: PresenceHandler[] = [];
  private typingHandlers = new Map<number, TypingHandler>();
  private subscriptions = new Map<string, { unsubscribe: () => void }>();

  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${window.location.host}/ws`;

      this.client = new Client({
        brokerURL: wsUrl,
        connectHeaders: {
          Authorization: `Bearer ${token}`,
        },
        reconnectDelay: 5000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        onConnect: () => {
          this.subscribeToPresence();
          resolve();
        },

        onStompError: (frame) => {
          console.error('STOMP error:', frame.headers['message']);
          reject(new Error(frame.headers['message']));
        },

        onWebSocketError: (event) => {
          console.error('WebSocket error:', event);
        },

        onDisconnect: () => {
          console.log('WebSocket disconnected');
        },
      });

      this.client.activate();
    });
  }

  disconnect(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.subscriptions.clear();
    this.messageHandlers.clear();
    this.typingHandlers.clear();
    this.presenceHandlers = [];
    this.client?.deactivate();
    this.client = null;
  }

  subscribeToConversation(conversationId: number, onMessage: MessageHandler): void {
    if (!this.client?.connected) return;

    const msgDest = `/topic/conversation.${conversationId}`;
    const typeDest = `/topic/conversation.${conversationId}.typing`;

    if (!this.subscriptions.has(msgDest)) {
      const sub = this.client.subscribe(msgDest, (frame: IMessage) => {
        const message: Message = JSON.parse(frame.body);
        const handler = this.messageHandlers.get(conversationId);
        handler?.(message);
      });
      this.subscriptions.set(msgDest, sub);
    }

    if (!this.subscriptions.has(typeDest)) {
      const sub = this.client.subscribe(typeDest, (frame: IMessage) => {
        const notification: TypingNotification = JSON.parse(frame.body);
        const handler = this.typingHandlers.get(conversationId);
        handler?.(notification);
      });
      this.subscriptions.set(typeDest, sub);
    }

    this.messageHandlers.set(conversationId, onMessage);
  }

  unsubscribeFromConversation(conversationId: number): void {
    const msgDest = `/topic/conversation.${conversationId}`;
    const typeDest = `/topic/conversation.${conversationId}.typing`;

    this.subscriptions.get(msgDest)?.unsubscribe();
    this.subscriptions.delete(msgDest);
    this.subscriptions.get(typeDest)?.unsubscribe();
    this.subscriptions.delete(typeDest);
    this.messageHandlers.delete(conversationId);
    this.typingHandlers.delete(conversationId);
  }

  onTyping(conversationId: number, handler: TypingHandler): void {
    this.typingHandlers.set(conversationId, handler);
  }

  private subscribeToPresence(): void {
    if (!this.client?.connected) return;

    const dest = '/topic/presence';
    if (!this.subscriptions.has(dest)) {
      const sub = this.client.subscribe(dest, (frame: IMessage) => {
        const event: PresenceEvent = JSON.parse(frame.body);
        this.presenceHandlers.forEach((h) => h(event));
      });
      this.subscriptions.set(dest, sub);
    }
  }

  onPresence(handler: PresenceHandler): void {
    this.presenceHandlers.push(handler);
  }

  sendMessage(conversationId: number, content: string): void {
    if (!this.client?.connected) return;
    this.client.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({ conversationId, content }),
    });
  }

  sendTyping(conversationId: number, typing: boolean): void {
    if (!this.client?.connected) return;
    this.client.publish({
      destination: '/app/chat.typing',
      body: JSON.stringify({ conversationId, typing }),
    });
  }

  get isConnected(): boolean {
    return this.client?.connected ?? false;
  }
}

export const wsService = new WebSocketService();
