import React, { createContext, useContext, ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './Auth';
import { useConversations } from '@/hooks/useConversations';

interface UnreadMessagesContextType {
  unreadCount: number;
}

const UnreadMessagesContext = createContext<UnreadMessagesContextType | undefined>(undefined);

export const UnreadMessagesProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const isMessengerPage = location.pathname === '/messenger';

  // Передаем isMessengerPage в useConversations
  const { conversations, isLoading: isLoadingConversations, totalUnreadCount } = useConversations(isMessengerPage);

  // unreadCount теперь напрямую берется из useConversations
  const unreadCount = totalUnreadCount;

  return (
    <UnreadMessagesContext.Provider value={{ unreadCount }}>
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