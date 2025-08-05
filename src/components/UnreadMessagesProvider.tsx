import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import { Message } from '@/types';

interface UnreadMessagesContextType {
  unreadCount: number;
  incrementUnread: () => void;
  resetUnread: () => void;
}

const UnreadMessagesContext = createContext<UnreadMessagesContextType | undefined>(undefined);

export const UnreadMessagesProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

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
    if (!user) {
      // Если пользователь вышел, сбрасываем счетчик
      setUnreadCount(0);
      return;
    }

    const channel = supabase
      .channel('chat_room_unread_tracker') // Отдельный канал для отслеживания непрочитанных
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

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, location.pathname]); // Зависим от user и location.pathname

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