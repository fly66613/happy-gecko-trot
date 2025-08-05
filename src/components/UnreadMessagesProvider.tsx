import React, { createContext, useContext, useState, ReactNode, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import { Message } from '@/types';
import { RealtimeChannel } from '@supabase/supabase-js';

interface UnreadMessagesContextType {
  unreadCount: number;
  incrementUnread: () => void;
  resetUnread: () => void;
}

const UnreadMessagesContext = createContext<UnreadMessagesContextType | undefined>(undefined);

export const UnreadMessagesProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const incrementUnread = () => {
    setUnreadCount(prev => prev + 1);
  };

  const resetUnread = () => {
    setUnreadCount(0);
  };

  // Сбрасываем счетчик, когда пользователь переходит на страницу чата
  useEffect(() => {
    if (location.pathname === '/chat') {
      resetUnread();
    }
  }, [location.pathname, resetUnread]);

  // Подписка на новые сообщения для отслеживания непрочитанных
  useEffect(() => {
    // Отписываемся от предыдущего канала, если он существует
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    // Если пользователь не загружен или не авторизован, не подписываемся
    if (authLoading || !user) {
      setUnreadCount(0); // Убедимся, что счетчик сброшен, если пользователь вышел
      return;
    }

    const channel = supabase
      .channel('chat_room_unread_tracker')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newMessage = payload.new as Message;

          // Если сообщение от текущего пользователя, не увеличиваем счетчик
          if (newMessage.sender_id === user.id) {
            return;
          }

          // Если пользователь не на странице чата, увеличиваем счетчик
          if (location.pathname !== '/chat') {
            setUnreadCount(prev => prev + 1);
          }
        }
      )
      .subscribe();

    channelRef.current = channel; // Сохраняем ссылку на канал

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [user, authLoading, location.pathname]); // Зависим от user, authLoading и location.pathname

  return (
    <UnreadMessagesContext.Provider value={{ unreadCount, incrementUnread, resetUnread }}>
      {children}
    </UnreadMessagesContext.Provider>
  );
};

export const useUnreadMessages = () => {
  const context = useContext(UnreadMessagesContext);
  if (context === undefined) {
    throw new Error('useUnreadMessages must be used within an UnreadMessagesProvider');
  }
  return context;
};