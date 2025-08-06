import React, { createContext, useContext, ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './Auth';
import { useConversations } from '@/hooks/useConversations';
import { useOnlineUsers } from '@/hooks/useOnlineUsers'; // Импорт нового хука

interface UnreadMessagesContextType {
  unreadCount: number;
  onlineUserIds: Set<string>; // Добавлено
}

const UnreadMessagesContext = createContext<UnreadMessagesContextType | undefined>(undefined);

export const UnreadMessagesProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const isMessengerPage = location.pathname === '/messenger';

  // Передаем isMessengerPage в useConversations
  const { conversations, isLoading: isLoadingConversations, totalUnreadCount } = useConversations(isMessengerPage);
  const onlineUserIds = useOnlineUsers(); // Используем новый хук

  // unreadCount теперь напрямую берется из useConversations
  const unreadCount = totalUnreadCount;

  return (
    <UnreadMessagesContext.Provider value={{ unreadCount, onlineUserIds }}>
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