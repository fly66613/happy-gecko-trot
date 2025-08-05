import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Profile } from '@/types';
import { showError } from '@/utils/toast';
import { useAuth } from '@/components/Auth';

export const useChat = () => {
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
        .limit(50); // Ограничим количество загружаемых сообщений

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
            // При вставке нового сообщения, нам нужно получить данные профиля отправителя
            // Supabase Realtime не включает связанные данные по умолчанию
            supabase
              .from('profiles')
              .select('id, first_name, last_name, avatar_url')
              .eq('id', payload.new.sender_id)
              .single()
              .then(({ data: profileData, error: profileError }) => {
                if (profileError) {
                  console.error('Ошибка получения профиля для нового сообщения:', profileError);
                  // Продолжаем без профиля, если не удалось получить
                  setMessages((prev) => [...prev, { ...payload.new, sender_profile: null } as Message]);
                } else {
                  setMessages((prev) => [...prev, { ...payload.new, sender_profile: profileData as Profile } as Message]);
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
  }, [fetchMessages]);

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
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)') // Запрашиваем профиль сразу
        .single();

      if (insertError) throw insertError;

      // Realtime уже добавит сообщение, но если мы хотим немедленно отобразить его
      // (без ожидания Realtime), можно добавить его здесь.
      // Однако, для простоты и избежания дублирования, полагаемся на Realtime.
      // Если Realtime не сработает мгновенно, пользователь увидит задержку.
      // Для более надежного UX, можно добавить сообщение в стейт, а затем удалить, когда придет Realtime.
      // Пока оставим так, чтобы Realtime был единственным источником истины.
    } catch (err: any) {
      console.error('Ошибка отправки сообщения:', err);
      showError(err.message || 'Не удалось отправить сообщение.');
    }
  };

  return { messages, isLoading, error, sendMessage };
};