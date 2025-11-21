import { create } from 'zustand';
import { API_BASE_URL } from '@/lib/api';

export interface ChatRoom {
  id: string;
  trip_id: string;
  driver_id: string;
  name?: string;
  status: 'active' | 'archived' | 'closed';
  last_message_at?: string;
  last_message_preview?: string;
  origin: string;
  destination: string;
  trip_status: string;
  driver_name: string;
  driver_phone: string;
  driver_avatar?: string;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  message_type: 'text' | 'image' | 'video' | 'audio' | 'file' | 'location' | 'system';
  content?: string;
  file_url?: string;
  file_name?: string;
  file_size?: number;
  file_type?: string;
  latitude?: number;
  longitude?: number;
  reply_to_id?: string;
  edited_at?: string;
  sender_name: string;
  sender_avatar?: string;
  sender_role: string;
  is_read: boolean;
  reply_to_content?: string;
  reply_to_sender?: string;
  created_at: string;
}

export interface ChatTemplate {
  id: string;
  title: string;
  content: string;
  category?: string;
  is_global: boolean;
}

interface ChatState {
  rooms: ChatRoom[];
  currentRoom: ChatRoom | null;
  messages: ChatMessage[];
  templates: ChatTemplate[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchRooms: () => Promise<void>;
  fetchRoomForTrip: (tripId: string) => Promise<ChatRoom | null>;
  fetchMessages: (roomId: string, limit?: number, offset?: number) => Promise<void>;
  sendMessage: (roomId: string, data: {
    message_type: string;
    content?: string;
    file_url?: string;
    file_name?: string;
    latitude?: number;
    longitude?: number;
  }) => Promise<void>;
  markAsRead: (messageIds: string[]) => Promise<void>;
  fetchTemplates: (category?: string) => Promise<void>;
  setCurrentRoom: (room: ChatRoom | null) => void;
  clearMessages: () => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  rooms: [],
  currentRoom: null,
  messages: [],
  templates: [],
  isLoading: false,
  error: null,

  fetchRooms: async () => {
    set({ isLoading: true, error: null });
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const token = await AsyncStorage.getItem('auth_token');
      
      console.log('Fetching rooms from:', `${API_BASE_URL}/chat/rooms`);
      
      const response = await fetch(`${API_BASE_URL}/chat/rooms`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Fetch rooms error:', response.status, errorText);
        throw new Error(`Failed to fetch rooms: ${response.status}`);
      }

      const rooms = await response.json();
      console.log('Rooms fetched:', rooms.length);
      set({ rooms, isLoading: false });
    } catch (error: any) {
      console.error('fetchRooms error:', error);
      set({ error: error.message, isLoading: false });
    }
  },

  fetchRoomForTrip: async (tripId: string) => {
    set({ isLoading: true, error: null });
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const token = await AsyncStorage.getItem('auth_token');
      
      console.log('Fetching room for trip:', tripId);
      console.log('URL:', `${API_BASE_URL}/chat/rooms/trip/${tripId}`);
      
      const response = await fetch(
        `${API_BASE_URL}/chat/rooms/trip/${tripId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Fetch room error:', response.status, errorText);
        throw new Error(`Failed to fetch room: ${response.status} - ${errorText}`);
      }

      const room = await response.json();
      console.log('Room fetched successfully:', room.id);
      set({ currentRoom: room, isLoading: false });
      return room;
    } catch (error: any) {
      console.error('fetchRoomForTrip error:', error);
      set({ error: error.message, isLoading: false });
      return null;
    }
  },

  fetchMessages: async (roomId: string, limit = 50, offset = 0) => {
    set({ isLoading: true, error: null });
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const token = await AsyncStorage.getItem('auth_token');
      
      const response = await fetch(
        `${API_BASE_URL}/chat/rooms/${roomId}/messages?limit=${limit}&offset=${offset}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error('Failed to fetch messages');

      const messages = await response.json();
      set({ messages, isLoading: false });
    } catch (error: any) {
      console.error('fetchMessages error:', error);
      set({ error: error.message, isLoading: false });
    }
  },

  sendMessage: async (roomId: string, data) => {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const token = await AsyncStorage.getItem('auth_token');
      
      const response = await fetch(
        `${API_BASE_URL}/chat/rooms/${roomId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) throw new Error('Failed to send message');

      const newMessage = await response.json();
      
      // Add to messages list
      set(state => ({
        messages: [...state.messages, newMessage],
      }));

      // Refresh rooms to update last message
      get().fetchRooms();
    } catch (error: any) {
      console.error('sendMessage error:', error);
      set({ error: error.message });
      throw error;
    }
  },

  markAsRead: async (messageIds: string[]) => {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const token = await AsyncStorage.getItem('auth_token');
      
      await fetch(`${API_BASE_URL}/chat/messages/read`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message_ids: messageIds }),
      });

      // Update local state
      set(state => ({
        messages: state.messages.map(msg =>
          messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
        ),
      }));
    } catch (error: any) {
      console.error('Failed to mark as read:', error);
    }
  },

  fetchTemplates: async (category?: string) => {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const token = await AsyncStorage.getItem('auth_token');
      
      const url = category
        ? `${API_BASE_URL}/chat/templates?category=${category}`
        : `${API_BASE_URL}/chat/templates`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch templates');

      const templates = await response.json();
      set({ templates });
    } catch (error: any) {
      console.error('Failed to fetch templates:', error);
    }
  },

  setCurrentRoom: (room) => set({ currentRoom: room }),
  clearMessages: () => set({ messages: [] }),
  reset: () => set({
    rooms: [],
    currentRoom: null,
    messages: [],
    templates: [],
    isLoading: false,
    error: null,
  }),
}));
