import { useEffect, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function MessageArea() {
  const { messages, loading } = useChat();
  const { user } = useAuth();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) return 'Today';
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  };

  const shouldShowDate = (index: number) => {
    if (index === 0) return true;
    const prev = new Date(messages[index - 1].createdAt).toDateString();
    const curr = new Date(messages[index].createdAt).toDateString();
    return prev !== curr;
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500">Loading messages...</div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-500">
          <p className="text-lg mb-1">No messages yet</p>
          <p className="text-sm">Send the first message to start the conversation</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
      {messages.map((msg, index) => {
        const isOwn = msg.sender.id === user?.id;
        const showAvatar =
          !isOwn &&
          (index === messages.length - 1 || messages[index + 1].sender.id !== msg.sender.id);

        return (
          <div key={msg.id}>
            {shouldShowDate(index) && (
              <div className="flex items-center justify-center my-4">
                <span className="text-xs text-gray-500 bg-gray-800 px-3 py-1 rounded-full">
                  {formatDate(msg.createdAt)}
                </span>
              </div>
            )}

            <div className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
              {!isOwn && (
                <div className="w-8 flex-shrink-0">
                  {showAvatar && <Avatar name={msg.sender.displayName} size="sm" />}
                </div>
              )}

              <div
                className={`max-w-[70%] px-3.5 py-2 rounded-2xl ${
                  isOwn
                    ? 'bg-blue-600 text-white rounded-br-md'
                    : 'bg-gray-800 text-gray-100 rounded-bl-md'
                }`}
              >
                {!isOwn && (
                  <p className="text-xs font-medium text-blue-400 mb-0.5">
                    {msg.sender.displayName}
                  </p>
                )}
                <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                <p
                  className={`text-[10px] mt-1 ${
                    isOwn ? 'text-blue-200' : 'text-gray-500'
                  } text-right`}
                >
                  {formatTime(msg.createdAt)}
                </p>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
