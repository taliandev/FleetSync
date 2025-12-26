'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Send, MapPin, Smile, Paperclip, Phone, Video, Info, Sparkles } from 'lucide-react';
import TemplatePicker from './TemplatePicker';

interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  message_type: 'text' | 'image' | 'location' | 'file';
  content?: string;
  file_url?: string;
  latitude?: number;
  longitude?: number;
  sender_name: string;
  sender_avatar?: string;
  sender_role: string;
  is_read: boolean;
  created_at: string;
}

interface ChatRoom {
  id: string;
  trip_id: string;
  name?: string;
  driver_name: string;
  driver_avatar?: string;
}

interface ChatWithDriverProps {
  tripId: string;
  onClose: () => void;
}

export default function ChatWithDriver({ tripId, onClose }: ChatWithDriverProps) {
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Get or create room
  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');
        if (userStr) {
          const user = JSON.parse(userStr);
          setCurrentUserId(user.id);
          console.log('Current User ID:', user.id, 'Role:', user.role);
        }

        const response = await fetch(`http://localhost:8080/api/chat/rooms/trip/${tripId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const roomData = await response.json();
          setRoom(roomData);
          fetchMessages(roomData.id);
        }
      } catch (error) {
        console.error('Failed to fetch room:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoom();
  }, [tripId]);

  // Fetch messages
  const fetchMessages = async (roomId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/chat/rooms/${roomId}/messages?limit=100`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(data || []);
        setTimeout(scrollToBottom, 100);
        
        // Mark as read
        const unreadIds = data
          .filter((msg: ChatMessage) => !msg.is_read && msg.sender_id !== currentUserId)
          .map((msg: ChatMessage) => msg.id);
        
        if (unreadIds.length > 0) {
          markAsRead(unreadIds);
        }
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  // Mark messages as read
  const markAsRead = async (messageIds: string[]) => {
    try {
      const token = localStorage.getItem('token');
      await fetch('http://localhost:8080/api/chat/messages/read', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message_ids: messageIds }),
      });
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  // Auto-refresh messages
  useEffect(() => {
    if (!room) return;

    const interval = setInterval(() => {
      fetchMessages(room.id);
    }, 5000);

    return () => clearInterval(interval);
  }, [room]);

  // Send message
  const handleSend = async () => {
    if (!inputText.trim() || !room || isSending) return;

    const text = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/chat/rooms/${room.id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message_type: 'text',
          content: text,
        }),
      });

      if (response.ok) {
        const newMessage = await response.json();
        setMessages(prev => [...prev, newMessage]);
        setTimeout(scrollToBottom, 100);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      setInputText(text);
    } finally {
      setIsSending(false);
    }
  };

  // Handle Enter key
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-3xl h-[700px] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
        {/* Header - Messenger Style */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                {room?.driver_name?.charAt(0).toUpperCase() || 'D'}
              </div>
              <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full"></div>
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-lg">{room?.driver_name || 'Tài xế'}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Đang hoạt động
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="p-2 hover:bg-white/50 dark:hover:bg-gray-800 rounded-full transition-colors"
              title="Gọi điện"
            >
              <Phone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </button>
            <button
              className="p-2 hover:bg-white/50 dark:hover:bg-gray-800 rounded-full transition-colors"
              title="Video call"
            >
              <Video className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </button>
            <button
              className="p-2 hover:bg-white/50 dark:hover:bg-gray-800 rounded-full transition-colors"
              title="Thông tin"
            >
              <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors group"
            >
              <X className="w-5 h-5 text-gray-600 dark:text-gray-400 group-hover:text-red-600" />
            </button>
          </div>
        </div>

        {/* Messages - Messenger Style */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-950">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-full flex items-center justify-center mb-4">
                <Send className="w-10 h-10 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="text-gray-900 dark:text-white font-semibold text-lg">Chưa có tin nhắn</p>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-2 max-w-xs">
                Gửi tin nhắn đầu tiên để bắt đầu cuộc trò chuyện với tài xế
              </p>
            </div>
          ) : (
            messages.map((message) => {
              // isMyMessage = true means current user (manager) sent it → right side (blue)
              // isMyMessage = false means driver sent it → left side (white/gray)
              // Use sender_role as primary check, fallback to sender_id
              const isMyMessage = message.sender_role === 'manager' || message.sender_role === 'admin' || 
                                  (currentUserId && message.sender_id === currentUserId);
              
              console.log('Message:', message.content?.substring(0, 20), 'Role:', message.sender_role, 'IsMyMessage:', isMyMessage);
              
              return (
                <div
                  key={message.id}
                  className={`flex items-end gap-2 ${isMyMessage ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-200`}
                >
                  {!isMyMessage && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                      {message.sender_name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  
                  <div className={`max-w-[70%] ${isMyMessage ? 'items-end' : 'items-start'} flex flex-col`}>
                    {!isMyMessage && (
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 px-3 font-medium">{message.sender_name}</p>
                    )}
                    
                    <div
                      className={`rounded-2xl px-4 py-2.5 shadow-sm ${
                        isMyMessage
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {message.message_type === 'text' && (
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
                      )}
                      
                      {message.message_type === 'location' && (
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isMyMessage ? 'bg-white/20' : 'bg-blue-100 dark:bg-blue-900/30'}`}>
                            <MapPin className={`w-5 h-5 ${isMyMessage ? 'text-white' : 'text-blue-600 dark:text-blue-400'}`} />
                          </div>
                          <div>
                            <p className="font-semibold">{message.content || 'Vị trí hiện tại'}</p>
                            <p className={`text-xs mt-0.5 ${isMyMessage ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'}`}>
                              {message.latitude?.toFixed(6)}, {message.longitude?.toFixed(6)}
                            </p>
                          </div>
                        </div>
                      )}
                      
                      {message.message_type === 'image' && message.file_url && (
                        <div>
                          <img
                            src={message.file_url}
                            alt="Shared image"
                            className="rounded-xl max-w-full h-auto"
                          />
                          {message.content && <p className="mt-2">{message.content}</p>}
                        </div>
                      )}
                    </div>
                    
                    <div className={`flex items-center gap-1.5 mt-1 px-3 ${isMyMessage ? 'flex-row' : 'flex-row-reverse'}`}>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(message.created_at).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {isMyMessage && message.is_read && (
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">Đã xem</span>
                      )}
                    </div>
                  </div>
                  
                  {isMyMessage && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                      M
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input - Messenger Style */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="flex items-end gap-3">
            <div className="flex gap-1">
              <button
                onClick={() => setShowTemplatePicker(true)}
                className="p-2.5 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-full transition-all hover:scale-110"
                title="Chọn template"
              >
                <Sparkles className="w-5 h-5" />
              </button>
              <button
                className="p-2.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-all hover:scale-110"
                title="Đính kèm file"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <button
                className="p-2.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-all hover:scale-110"
                title="Emoji"
              >
                <Smile className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 relative">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Aa"
                className="w-full resize-none bg-gray-100 dark:bg-gray-800 border-0 rounded-3xl px-5 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-all"
                rows={1}
                disabled={isSending}
                style={{ minHeight: '44px', maxHeight: '120px' }}
              />
            </div>
            
            <button
              onClick={handleSend}
              disabled={!inputText.trim() || isSending}
              className="p-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full hover:from-blue-700 hover:to-indigo-700 transition-all disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:scale-105 active:scale-95"
            >
              {isSending ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
            Nhấn <kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-800 rounded text-xs">Enter</kbd> để gửi
          </p>
        </div>
      </div>

      {/* Template Picker Modal */}
      {showTemplatePicker && (
        <TemplatePicker
          onSelect={(content) => {
            setInputText(content);
            setShowTemplatePicker(false);
          }}
          onClose={() => setShowTemplatePicker(false)}
        />
      )}
    </div>
  );
}
