import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import OnlineIndicator from './OnlineIndicator';
import type { Conversation } from '../types';

interface Props {
  onNewChat: () => void;
}

export default function ConversationList({ onNewChat }: Props) {
  const { conversations, activeConversation, setActiveConversation, onlineUsers } = useChat();
  const { user, logout } = useAuth();

  const getConversationName = (conv: Conversation) => {
    if (conv.type === 'GROUP') return conv.name || 'Group Chat';
    const other = conv.members.find((m) => m.id !== user?.id);
    return other?.displayName || other?.username || 'Unknown';
  };

  const getOtherUser = (conv: Conversation) => {
    if (conv.type === 'PRIVATE') {
      return conv.members.find((m) => m.id !== user?.id);
    }
    return null;
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border-r border-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-white">Chats</h2>
          <button
            onClick={onNewChat}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            title="New conversation"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <OnlineIndicator online={true} />
          <span>{user?.displayName}</span>
          <button onClick={logout} className="ml-auto text-gray-500 hover:text-red-400 text-xs">
            Sign out
          </button>
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="p-6 text-center text-gray-500 text-sm">
            No conversations yet. Start a new chat!
          </div>
        ) : (
          conversations.map((conv) => {
            const name = getConversationName(conv);
            const otherUser = getOtherUser(conv);
            const isActive = activeConversation?.id === conv.id;

            return (
              <button
                key={conv.id}
                onClick={() => setActiveConversation(conv)}
                className={`w-full flex items-center gap-3 p-3 hover:bg-gray-800/50 transition-colors ${
                  isActive ? 'bg-gray-800' : ''
                }`}
              >
                <div className="relative">
                  <Avatar name={name} size="md" />
                  {otherUser && (
                    <span className="absolute -bottom-0.5 -right-0.5">
                      <OnlineIndicator online={onlineUsers.has(otherUser.id)} />
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white truncate">{name}</span>
                    <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                      {formatTime(conv.lastMessage?.createdAt)}
                    </span>
                  </div>
                  {conv.lastMessage && (
                    <p className="text-xs text-gray-400 truncate mt-0.5">
                      {conv.lastMessage.sender.username}: {conv.lastMessage.content}
                    </p>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
