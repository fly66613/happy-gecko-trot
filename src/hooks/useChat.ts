import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Profile } from '@/types';
import { showError } from '@/utils/toast';
import { useAuth } from '@/components/Auth';

interface UseChatOptions {
  onNewMessage?: (message: Message) => void;
}

export const useChat = (options?: UseChatOptions) => {
  const { user } = useAuth();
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
            // Если сообщение от текущего пользователя, оно уже добавлено функцией sendMessage.
            // Поэтому обрабатываем здесь только сообщения от других пользователей.
            if (user && payload.new.sender_id === user.id) {
              return;
            }

            // Для сообщений от других пользователей, получаем их профиль и добавляем сообщение
            supabase
              .from('profiles')
              .select('id, first_name, last_name, avatar_url')
              .eq('id', payload.new.sender_id)
              .single()
              .then(({ data: profileData, error: profileError }) => {
                const newMessage: Message = { ...payload.new, sender_profile: profileData as Profile } as Message;
                if (profileError) {
                  console.error('Ошибка получения профиля для нового сообщения:', profileError);
                  newMessage.sender_profile = null; // Устанавливаем null, если профиль не найден
                }
                setMessages((prev) => [...prev, newMessage]);
                options?.onNewMessage?.(newMessage); // Вызываем колбэк для нового сообщения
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
  }, [fetchMessages, user, options?.onNewMessage]); // Добавлено 'options?.onNewMessage' в зависимости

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
      // Немедленно вставляем и выбираем сообщение с профилем отправителя
      const { data, error: insertError } = await supabase
        .from('messages')
        .insert({ sender_id: user.id, content: content.trim() })
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)')
        .single();

      if (insertError) throw insertError;

      // Если успешно, немедленно добавляем сообщение в состояние
      if (data) {
        setMessages((prev) => {
          // Проверяем на дубликаты, если Realtime также сработает быстро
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