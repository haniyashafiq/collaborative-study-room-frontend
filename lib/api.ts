import axios from 'axios';
import { useAuthStore } from '../store';
import {
  CreateRoomData,
  LoginFormData,
  MessageResponse,
  ParticipantResponse,
  RegisterFormData,
  RoomResponse,
  UserOut,
} from '../types';

// Use environment variable or fallback to localhost
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Request Interceptor to add JWT
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// API Functions
export const authApi = {
  login: async (data: LoginFormData): Promise<{ access_token: string; token_type: string }> => {
    // OAuth2PasswordRequestForm expects form-data usually, but spec says x-www-form-urlencoded body
    const params = new URLSearchParams();
    params.append('username', data.username);
    params.append('password', data.password);

    const response = await api.post('/auth/token', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return response.data;
  },
  register: async (data: RegisterFormData): Promise<UserOut> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },
  getMe: async (): Promise<UserOut> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const roomsApi = {
  getAll: async (skip = 0, limit = 20): Promise<RoomResponse[]> => {
    const response = await api.get('/rooms/', { params: { skip, limit } });
    return response.data;
  },
  getOne: async (roomId: number): Promise<RoomResponse> => {
    const response = await api.get(`/rooms/${roomId}`);
    return response.data;
  },
  create: async (data: CreateRoomData): Promise<RoomResponse> => {
    const response = await api.post('/rooms/', data);
    return response.data;
  },
  join: async (roomId: number): Promise<ParticipantResponse> => {
    // The backend spec says POST /participants/ with { room_id }
    const response = await api.post('/participants/', { room_id: roomId });
    return response.data;
  },
  getMessages: async (roomId: number): Promise<MessageResponse[]> => {
    const response = await api.get(`/messages/rooms/${roomId}`);
    return response.data;
  },
};
