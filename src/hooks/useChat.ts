import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Profile } from '@/types';
import { showError } from '@/utils/toast';
import { useAuth } from '@/components/Auth';
import { useUnreadMessages } from '@/components/UnreadMessagesProvider'; // Импорт нового хука
import { useLocation } from 'react-router-dom'; // Импорт useLocation

interface UseChatOptions {
  // onNewMessage?: (message: Message) => void; // Больше не нужен
}

export const useChat = (options?: UseChatOptions) => {
  const { user } = useAuth();
  const { incrementUnread } = useUnreadMessages(); // Используем хук для обновления счетчика
  const location = useLocation(); // Получаем текущий путь
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)')
        .order('created_at', { ascending: true })
        .limit(50);

      if (messagesError) throw messagesError;

      setMessages(messagesData as Message[]);
    } catch (err: any) {
      console.error('Ошибка загрузки сообщений:', err);
      setError(err.message || 'Не удалось загрузить сообщения.');
      showError(err.message || 'Не удалось загрузить сообщения.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();

    const channel = supabase
      .channel('chat_room')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            if (user && payload.new.sender_id === user.id) {
              // Сообщение от текущего пользователя, оно уже добавлено функцией sendMessage.
              return;
            }

            supabase
              .from('profiles')
              .select('id, first_name, last_name, avatar_url')
              .eq('id', payload.new.sender_id)
              .single()
              .then(({ data: profileData, error: profileError }) => {
                const newMessage: Message = { ...payload.new, sender_profile: profileData as Profile } as Message;
                if (profileError) {
                  console.error('Ошибка получения профиля для нового сообщения:', profileError);
                  newMessage.sender_profile = null;
                }
                setMessages((prev) => [...prev, newMessage]);

                // Увеличиваем счетчик непрочитанных, если пользователь не на странице чата
                if (location.pathname !== '/chat') {
                  incrementUnread();
                }
              });
          } else if (payload.eventType === 'DELETE') {
            setMessages((prev) => prev.filter((msg) => msg.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setMessages((prev) =>
              prev.map((msg) => (msg.id === payload.new.id ? { ...msg, ...payload.new } : msg))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchMessages, user, incrementUnread, location.pathname]); // Добавлено incrementUnread и location.pathname в зависимости

  const sendMessage = async (content: string) => {
    if (!user) {
      showError('Вы не авторизованы для отправки сообщений.');
      return;
    }
    if (!content.trim()) {
      showError('Сообщение не может быть пустым.');
      return;
    }

    try {
      const { data, error: insertError } = await supabase
        .from('messages')
        .insert({ sender_id: user.id, content: content.trim() })
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)')
        .single();

      if (insertError) throw insertError;

      if (data) {
        setMessages((prev) => {
          if (prev.some(msg => msg.id === data.id)) {
            return prev;
          }
          return [...prev, data as Message];
        });
      }
    } catch (err: any) {
      console.error('Ошибка отправки сообщения:', err);
      showError(err.message || 'Не удалось отправить сообщение.');
    }
  };

  return { messages, isLoading, error, sendMessage };
};