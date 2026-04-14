import { useState, useEffect, useCallback } from 'react';
import { userApi } from '../services/api';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import type { User } from '../types';

interface Props {
  onClose: () => void;
}

export default function UserSearch({ onClose }: Props) {
  const { createConversation, setActiveConversation } = useChat();
  const { user: currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  const [isGroup, setIsGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await userApi.search(q);
      setResults(data.filter((u) => u.id !== currentUser?.id));
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    const timeout = setTimeout(() => search(query), 300);
    return () => clearTimeout(timeout);
  }, [query, search]);

  const handleStartPrivateChat = async (targetUser: User) => {
    try {
      const conv = await createConversation('PRIVATE', [targetUser.id]);
      setActiveConversation(conv);
      onClose();
    } catch (err) {
      console.error('Failed to create conversation', err);
    }
  };

  const toggleUserSelection = (u: User) => {
    setSelectedUsers((prev) =>
      prev.find((s) => s.id === u.id) ? prev.filter((s) => s.id !== u.id) : [...prev, u]
    );
  };

  const handleCreateGroup = async () => {
    if (selectedUsers.length < 2 || !groupName.trim()) return;
    try {
      const conv = await createConversation(
        'GROUP',
        selectedUsers.map((u) => u.id),
        groupName.trim()
      );
      setActiveConversation(conv);
      onClose();
    } catch (err) {
      console.error('Failed to create group', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl w-full max-w-md border border-gray-800 shadow-2xl max-h-[80vh] flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-white">New Conversation</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-white p-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setIsGroup(false)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                !isGroup ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              Direct Message
            </button>
            <button
              onClick={() => setIsGroup(true)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isGroup ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              Group Chat
            </button>
          </div>

          {isGroup && (
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full px-3 py-2 mb-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Group name"
            />
          )}

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search users by username..."
            autoFocus
          />
        </div>

        {isGroup && selectedUsers.length > 0 && (
          <div className="px-4 py-2 border-b border-gray-800 flex flex-wrap gap-1.5">
            {selectedUsers.map((u) => (
              <span
                key={u.id}
                className="inline-flex items-center gap-1 bg-blue-600/20 text-blue-400 text-xs px-2 py-1 rounded-full"
              >
                {u.username}
                <button onClick={() => toggleUserSelection(u)} className="hover:text-white">
                  x
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {loading && <div className="p-4 text-gray-500 text-sm text-center">Searching...</div>}

          {!loading && results.length === 0 && query.length >= 2 && (
            <div className="p-4 text-gray-500 text-sm text-center">No users found</div>
          )}

          {results.map((u) => (
            <button
              key={u.id}
              onClick={() => (isGroup ? toggleUserSelection(u) : handleStartPrivateChat(u))}
              className={`w-full flex items-center gap-3 p-3 hover:bg-gray-800/50 transition-colors ${
                selectedUsers.find((s) => s.id === u.id) ? 'bg-blue-600/10' : ''
              }`}
            >
              <Avatar name={u.displayName} size="md" />
              <div className="text-left">
                <p className="text-sm font-medium text-white">{u.displayName}</p>
                <p className="text-xs text-gray-400">@{u.username}</p>
              </div>
              {isGroup && selectedUsers.find((s) => s.id === u.id) && (
                <svg className="w-5 h-5 text-blue-400 ml-auto" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>

        {isGroup && (
          <div className="p-3 border-t border-gray-800">
            <button
              onClick={handleCreateGroup}
              disabled={selectedUsers.length < 2 || !groupName.trim()}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
            >
              Create Group ({selectedUsers.length} members)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
