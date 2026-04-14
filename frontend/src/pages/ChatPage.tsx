import { useState } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import ConversationList from '../components/ConversationList';
import MessageArea from '../components/MessageArea';
import MessageInput from '../components/MessageInput';
import UserSearch from '../components/UserSearch';
import Avatar from '../components/Avatar';
import OnlineIndicator from '../components/OnlineIndicator';

export default function ChatPage() {
  const { activeConversation, onlineUsers } = useChat();
  const { user } = useAuth();
  const [showSearch, setShowSearch] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  const getConversationTitle = () => {
    if (!activeConversation) return '';
    if (activeConversation.type === 'GROUP') return activeConversation.name || 'Group Chat';
    const other = activeConversation.members.find((m) => m.id !== user?.id);
    return other?.displayName || other?.username || 'Unknown';
  };

  const getOtherUserId = () => {
    if (!activeConversation || activeConversation.type !== 'PRIVATE') return null;
    const other = activeConversation.members.find((m) => m.id !== user?.id);
    return other?.id ?? null;
  };

  return (
    <div className="h-screen bg-gray-950 flex">
      {/* Sidebar */}
      <div
        className={`${
          showSidebar ? 'w-80' : 'w-0'
        } flex-shrink-0 transition-all duration-200 overflow-hidden md:w-80`}
      >
        <ConversationList onNewChat={() => setShowSearch(true)} />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeConversation ? (
          <>
            {/* Chat Header */}
            <div className="flex items-center gap-3 px-4 py-3 bg-gray-900 border-b border-gray-800">
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="md:hidden p-1 text-gray-400 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <Avatar name={getConversationTitle()} size="md" />
              <div>
                <h3 className="text-white font-medium text-sm">{getConversationTitle()}</h3>
                <div className="flex items-center gap-1.5">
                  {getOtherUserId() && (
                    <>
                      <OnlineIndicator online={onlineUsers.has(getOtherUserId()!)} size="sm" />
                      <span className="text-xs text-gray-400">
                        {onlineUsers.has(getOtherUserId()!) ? 'Online' : 'Offline'}
                      </span>
                    </>
                  )}
                  {activeConversation.type === 'GROUP' && (
                    <span className="text-xs text-gray-400">
                      {activeConversation.members.length} members
                    </span>
                  )}
                </div>
              </div>
            </div>

            <MessageArea />
            <MessageInput />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-400">Select a conversation</h3>
              <p className="text-sm text-gray-600 mt-1">
                Choose from your existing conversations or start a new one
              </p>
            </div>
          </div>
        )}
      </div>

      {showSearch && <UserSearch onClose={() => setShowSearch(false)} />}
    </div>
  );
}
