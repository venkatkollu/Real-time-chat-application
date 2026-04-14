import axios from 'axios';
import type { AuthResponse, Conversation, Message, Page, User } from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data: { username: string; password: string; email?: string; displayName?: string }) =>
    api.post<AuthResponse>('/auth/register', data),

  login: (data: { username: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data),
};

export const userApi = {
  me: () => api.get<User>('/users/me'),
  search: (q: string) => api.get<User[]>('/users/search', { params: { q } }),
};

export const conversationApi = {
  create: (data: { type: string; name?: string; memberIds: number[] }) =>
    api.post<Conversation>('/conversations', data),

  list: () => api.get<Conversation[]>('/conversations'),

  get: (id: number) => api.get<Conversation>(`/conversations/${id}`),

  getMessages: (id: number, page = 0, size = 50) =>
    api.get<Page<Message>>(`/conversations/${id}/messages`, { params: { page, size } }),

  addMember: (conversationId: number, userId: number) =>
    api.post<Conversation>(`/conversations/${conversationId}/members`, { userId }),

  getMembers: (id: number) => api.get<User[]>(`/conversations/${id}/members`),
};

export default api;
