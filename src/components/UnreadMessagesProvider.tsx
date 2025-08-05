import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface UnreadMessagesContextType {
  unreadCount: number;
  incrementUnread: () => void;
  resetUnread: () => void;
}

const UnreadMessagesContext = createContext<UnreadMessagesContextType | undefined>(undefined);

export const UnreadMessagesProvider = ({ children }: { children: ReactNode }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();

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
  }, [location.pathname]); // Зависимость от изменения пути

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