import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Profile } from '@/types';
import { showError, showSuccess } from '@/utils/toast';
import { useAuth } from '@/components/Auth';
import { useUnreadMessages } from '@/components/UnreadMessagesProvider';
import { useLocation } from 'react-router-dom';
import { RealtimeChannel } from '@supabase/supabase-js';

export const useChat = () => {
  const { user } = useAuth();
  const { incrementUnread } = useUnreadMessages();
  const location = useLocation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null); // Добавляем useRef для канала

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

      // Filter out messages deleted by the current user on initial fetch
      const filteredMessages = messagesData.filter(msg => 
        !user || !msg.deleted_by_users || !msg.deleted_by_users.includes(user.id)
      );
      setMessages(filteredMessages as Message[]);
    } catch (err: any) {
      console.error('Ошибка загрузки сообщений:', err);
      setError(err.message || 'Не удалось загрузить сообщения.');
      showError(err.message || 'Не удалось загрузить сообщения.');
    } finally {
      setIsLoading(false);
    }
  }, [user]); // Зависимость от user, так как фильтрация зависит от него

  useEffect(() => {
    // Очищаем предыдущий канал, если он существует
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    // Перезагружаем сообщения при изменении пользователя
    fetchMessages();

    // Настраиваем новый канал Realtime
    const channel = supabase
      .channel('chat_room_display')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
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
                
                // Добавляем только если не удалено текущим пользователем
                if (!user || !newMessage.deleted_by_users || !newMessage.deleted_by_users.includes(user.id)) {
                  setMessages((prev) => [...prev, newMessage]);
                }

                // Логика счетчика непрочитанных сообщений (остается в UnreadMessagesProvider)
                if (user && newMessage.sender_id !== user.id && location.pathname !== '/chat') {
                  incrementUnread();
                }
              });
          } else if (payload.eventType === 'DELETE') {
            setMessages((prev) => prev.filter((msg) => msg.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setMessages((prev) =>
              prev.map((msg) => {
                if (msg.id === payload.new.id) {
                  const updatedMessageData = payload.new as Partial<Message>;
                  const deletedByUsers = updatedMessageData.deleted_by_users || [];
                  
                  console.log('Realtime UPDATE event for message:', msg.id);
                  console.log('Payload new deleted_by_users:', deletedByUsers);
                  console.log('Current user ID:', user?.id);

                  // If the message is now marked as deleted for the current user, remove it from display
                  if (user && deletedByUsers.includes(user.id)) {
                    console.log('Message should be removed for current user:', msg.id);
                    return null;
                  }
                  
                  // Preserve sender_profile if it's not part of the update payload
                  const senderProfile = msg.sender_profile; 
                  return { ...msg, ...updatedMessageData, sender_profile: senderProfile };
                }
                return msg;
              }).filter(Boolean) as Message[]
            );
          }
        }
      )
      .subscribe();

    channelRef.current = channel; // Сохраняем ссылку на канал в useRef

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [fetchMessages, user, incrementUnread, location.pathname]); // Зависимости: fetchMessages (которая зависит от user), user, incrementUnread, location.pathname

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

  const deleteMessageForSelf = async (messageId: string) => {
    if (!user) {
      showError('Вы не авторизованы для удаления сообщений.');
      return;
    }
    try {
      // Fetch current message to get existing deleted_by_users
      const { data: currentMessage, error: fetchError } = await supabase
        .from('messages')
        .select('deleted_by_users')
        .eq('id', messageId)
        .single();

      if (fetchError) throw fetchError;

      const currentDeletedByUsers = currentMessage?.deleted_by_users || [];
      if (currentDeletedByUsers.includes(user.id)) {
        showSuccess('Сообщение уже удалено для вас.');
        return;
      }

      const newDeletedByUsers = [...currentDeletedByUsers, user.id];

      const { error: updateError } = await supabase
        .from('messages')
        .update({ deleted_by_users: newDeletedByUsers })
        .eq('id', messageId);

      if (updateError) throw updateError;
      showSuccess('Сообщение удалено для вас.');
      // Realtime listener will handle updating the local state
    } catch (err: any) {
      console.error('Ошибка удаления сообщения для себя:', err);
      showError(err.message || 'Не удалось удалить сообщение для себя.');
    }
  };

  const deleteMessageForAll = async (messageId: string) => {
    if (!user) {
      showError('Вы не авторизованы для удаления сообщений.');
      return;
    }
    try {
      // Verify sender_id before deleting for all
      const { data: messageToDelete, error: fetchError } = await supabase
        .from('messages')
        .select('sender_id')
        .eq('id', messageId)
        .single();

      if (fetchError) throw fetchError;
      if (!messageToDelete || messageToDelete.sender_id !== user.id) {
        showError('Вы можете удалить для всех только свои сообщения.');
        return;
      }

      const { error: deleteError } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      if (deleteError) throw deleteError;
      showSuccess('Сообщение удалено для всех.');
      // Realtime listener will handle updating the local state
    } catch (err: any) {
      console.error('Ошибка удаления сообщения для всех:', err);
      showError(err.message || 'Не удалось удалить сообщение для всех.');
    }
  };

  return { messages, isLoading, error, sendMessage, deleteMessageForSelf, deleteMessageForAll };
};