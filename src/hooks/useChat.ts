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
          console.log('Realtime message payload received:', payload); // Лог 1: Получен payload от Realtime

          if (payload.eventType === 'INSERT') {
            if (user && payload.new.sender_id === user.id) {
              console.log('Realtime: Message is from current user, skipping notification.'); // Лог 2: Сообщение от текущего пользователя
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
                console.log('Realtime: Calling onNewMessage callback with:', newMessage); // Лог 3: Вызов onNewMessage
                options?.onNewMessage?.(newMessage);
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
  }, [fetchMessages, user, options?.onNewMessage]);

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