// API Response Types based on OpenAPI
export interface UserOut {
  username: string;
  email: string;
  id: number;
}

export interface UserResponse extends UserOut {
  created_at: string;
}

export interface ParticipantResponse {
  id: number;
  room_id: number;
  user: UserResponse;
}

export interface MessageResponse {
  id: number;
  content: string;
  timestamp: string;
  user: UserOut; // Simplified user object in message
  room_id: number;
}

export interface RoomResponse {
  id: number;
  name: string;
  creator_id: number | null;
  participants: ParticipantResponse[];
}

export interface TimerResponse {
  room_id: number;
  duration: number;
  remaining: number;
  is_running: boolean;
}

// WebSocket Event Types
export type WSEventType = 
  | 'new_message' 
  | 'timer_update' 
  | 'previous_message' 
  | 'user_joined' 
  | 'user_left';

export interface WSMessagePayload {
  event: 'new_message' | 'previous_message';
  message: MessageResponse;
}

export interface WSTimerPayload {
  event: 'timer_update';
  timer: TimerResponse;
}

export interface WSUserPayload {
  event: 'user_joined' | 'user_left';
  username: string;
}

export type IncomingWSEvent = WSMessagePayload | WSTimerPayload | WSUserPayload;

// Form Types
export interface LoginFormData {
  username: string;
  password: string;
}

export interface RegisterFormData {
  username: string;
  email: string;
  password: string;
}

export interface CreateRoomData {
  name: string;
}
