import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './Auth';
import { useConversations } from '@/hooks/useConversations'; // Импорт useConversations

interface UnreadMessagesContextType {
  unreadCount: number;
  resetUnread: () => void;
}

const UnreadMessagesContext = createContext<UnreadMessagesContextType | undefined>(undefined);

export const UnreadMessagesProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const { conversations, isLoading: isLoadingConversations, totalUnreadCount } = useConversations(); // Используем useConversations

  const [currentUnreadCount, setCurrentUnreadCount] = useState(0);

  // Обновляем локальный счетчик при изменении totalUnreadCount из хука
  useEffect(() => {
    if (!isLoadingConversations) {
      setCurrentUnreadCount(totalUnreadCount);
    }
  }, [totalUnreadCount, isLoadingConversations]);

  // Сбрасываем счетчик, когда пользователь переходит на страницу мессенджера
  useEffect(() => {
    if (location.pathname === '/messenger') {
      // На странице мессенджера счетчик должен быть 0, так как все беседы считаются просмотренными
      // Логика отметки прочитанных сообщений теперь в useMessages и ConversationList
      setCurrentUnreadCount(0);
    }
  }, [location.pathname]);

  const resetUnread = () => {
    // Эта функция теперь может быть использована для сброса, если потребуется,
    // но основная логика чтения теперь в useConversations/useMessages
    setCurrentUnreadCount(0);
  };

  return (
    <UnreadMessagesContext.Provider value={{ unreadCount: currentUnreadCount, resetUnread }}>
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