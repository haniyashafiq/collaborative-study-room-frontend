import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { roomsApi, WS_BASE_URL } from '../../lib/api';
import { useAuthStore } from '../../store';
import { 
  MessageResponse, 
  TimerResponse, 
  IncomingWSEvent 
} from '../../types';
import { 
  Send, 
  Play, 
  Square, 
  Clock, 
  Users, 
  LogOut,
  MessageSquare
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

export const RoomPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const roomId = parseInt(id || '0');
  const { token, user } = useAuthStore();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [timer, setTimer] = useState<TimerResponse>({ 
    room_id: roomId, duration: 1500, remaining: 1500, is_running: false 
  });
  const [inputMsg, setInputMsg] = useState('');
  const [participants, setParticipants] = useState<string[]>([]); // simplified for now
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // WebSocket Reference
  const wsRef = useRef<WebSocket | null>(null);

  // Initial Data Fetch
  const { data: roomData, isLoading: isRoomLoading } = useQuery({
    queryKey: ['room', roomId],
    queryFn: () => roomsApi.getOne(roomId),
    enabled: !!roomId
  });

  // Fetch existing messages
  const { data: initialMessages } = useQuery({
    queryKey: ['messages', roomId],
    queryFn: () => roomsApi.getMessages(roomId),
    enabled: !!roomId
  });

  // Load initial messages on mount
  useEffect(() => {
    if (initialMessages) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  // Join Room effect
  useEffect(() => {
    if (roomId && token) {
      roomsApi.join(roomId).catch((error) => {
        console.error("Failed to join room:", error.response?.data || error.message);
        // Silently ignore if already joined
      });
    }
  }, [roomId, token]);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // WebSocket Connection
  useEffect(() => {
    if (!roomId || !token) return;

    const wsUrl = `${WS_BASE_URL}/ws/rooms/${roomId}?token=${token}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('Connected to Room WS');
    };

    ws.onmessage = (event) => {
      try {
        const data: IncomingWSEvent = JSON.parse(event.data);
        
        switch (data.event) {
          case 'new_message':
          case 'previous_message':
            setMessages((prev) => {
              // Deduplicate based on ID just in case
              if (prev.some(m => m.id === data.message.id)) return prev;
              return [...prev, data.message].sort((a, b) => 
                new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
              );
            });
            break;
            
          case 'timer_update':
            setTimer(data.timer);
            break;
            
          case 'user_joined':
            toast.info(`${data.username} joined the room`);
            break;
            
          case 'user_left':
            toast.info(`${data.username} left the room`);
            break;
        }
      } catch (e) {
        console.error("Failed to parse WS message", e);
      }
    };

    ws.onerror = (e) => {
      console.error("WS Error", e);
      // Only show toast if connection was established before
      if (ws.readyState === ws.OPEN) {
        toast.error("Connection lost. Reconnecting...");
      }
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
    };

    return () => {
      if (ws.readyState === ws.OPEN || ws.readyState === ws.CONNECTING) {
        ws.close();
      }
    };
  }, [roomId, token]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || !wsRef.current) return;

    wsRef.current.send(JSON.stringify({
      type: 'message',
      content: inputMsg
    }));
    setInputMsg('');
  };

  const startTimer = (minutes: number) => {
    if (!wsRef.current) return;
    wsRef.current.send(JSON.stringify({
      type: 'timer',
      content: {
        event: 'start_timer',
        duration: minutes * 60
      }
    }));
  };

  const stopTimer = () => {
    if (!wsRef.current) return;
    wsRef.current.send(JSON.stringify({
      type: 'timer',
      content: {
        event: 'stop_timer'
      }
    }));
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (isRoomLoading) return <div className="h-screen flex items-center justify-center">Loading Room...</div>;

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col lg:flex-row gap-6">
      
      {/* Left Column: Timer & Info */}
      <div className="lg:w-1/3 flex flex-col gap-6">
        {/* Timer Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center flex flex-col items-center justify-center relative overflow-hidden">
          <div className={`absolute top-0 left-0 w-full h-2 ${timer.is_running ? 'bg-green-500 animate-pulse' : 'bg-slate-200'}`}></div>
          
          <h2 className="text-slate-500 font-medium mb-6 flex items-center">
            <Clock className="w-5 h-5 mr-2" /> Focus Timer
          </h2>
          
          <div className="text-7xl font-bold font-mono text-slate-800 mb-8 tracking-tighter">
            {formatTime(timer.remaining)}
          </div>

          <div className="flex gap-4 w-full justify-center">
            {!timer.is_running ? (
              <button 
                onClick={() => startTimer(25)}
                className="flex items-center justify-center px-8 py-3 bg-primary text-white rounded-full hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 font-semibold"
              >
                <Play className="w-5 h-5 mr-2" /> Start 25m
              </button>
            ) : (
              <button 
                onClick={stopTimer}
                className="flex items-center justify-center px-8 py-3 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all shadow-lg shadow-red-500/30 font-semibold"
              >
                <Square className="w-5 h-5 mr-2 fill-current" /> Stop
              </button>
            )}
          </div>
          
          {/* Quick presets */}
          {!timer.is_running && (
            <div className="mt-6 flex gap-2 text-sm text-slate-500">
              <button onClick={() => startTimer(5)} className="hover:text-primary underline">5m Break</button>
              <span>•</span>
              <button onClick={() => startTimer(50)} className="hover:text-primary underline">50m Focus</button>
            </div>
          )}
        </div>

        {/* Room Info Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex-1">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{roomData?.name}</h1>
              <p className="text-sm text-slate-500">ID: {roomId}</p>
            </div>
            <button 
              onClick={() => navigate('/')}
              className="text-slate-400 hover:text-slate-600"
              title="Leave Room"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-700 flex items-center mb-3">
              <Users className="w-4 h-4 mr-2" /> Participants
            </h3>
            <div className="space-y-2">
              {roomData?.participants?.map((p) => (
                <div key={p.id} className="flex items-center space-x-2 text-sm text-slate-600">
                  <div className="w-2 h-2 rounded-full bg-green-400"></div>
                  <span>{p.user?.username || 'Unknown User'}</span>
                  {p.user?.id === user?.id && <span className="text-xs text-slate-400">(You)</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Chat */}
      <div className="lg:w-2/3 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center">
          <MessageSquare className="w-5 h-5 text-slate-400 mr-2" />
          <h3 className="font-semibold text-slate-700">Room Chat</h3>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
          {messages.length === 0 && (
            <div className="text-center text-slate-400 mt-10">No messages yet. Say hello!</div>
          )}
          {messages.map((msg) => {
            const isMe = msg.user.username === user?.username;
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                  isMe 
                    ? 'bg-primary text-white rounded-br-none' 
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
                }`}>
                  {!isMe && (
                    <div className="text-xs font-bold text-slate-500 mb-1">{msg.user.username}</div>
                  )}
                  <p className="text-sm">{msg.content}</p>
                  <div className={`text-[10px] mt-1 text-right ${isMe ? 'text-blue-200' : 'text-slate-400'}`}>
                    {format(new Date(msg.timestamp), 'h:mm a')}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-white border-t border-slate-100">
          <form onSubmit={sendMessage} className="flex gap-2">
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 rounded-full border border-slate-300 px-4 py-2 focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
            />
            <button 
              type="submit" 
              disabled={!inputMsg.trim()}
              className="p-2 bg-primary text-white rounded-full hover:bg-blue-600 disabled:bg-slate-300 transition-colors flex items-center justify-center w-10 h-10"
            >
              <Send className="w-5 h-5 ml-0.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
