import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Profile, ConversationParticipant } from '@/types';
import { showError, showSuccess } from '@/utils/toast';
import { useAuth } from '@/components/Auth';
import { RealtimeChannel } from '@supabase/supabase-js';

export const useMessages = (conversationId: string | null) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [participants, setParticipants] = useState<ConversationParticipant[]>([]); // Новое состояние для участников
  const channelRef = useRef<RealtimeChannel | null>(null);

  const fetchMessagesAndParticipants = useCallback(async () => { // Переименована функция
    if (!conversationId) {
      setMessages([]);
      setParticipants([]); // Очищаем участников
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      // Получаем сообщения
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(50);

      if (messagesError) throw messagesError;

      const filteredMessages = messagesData.filter(msg =>
        !user || !msg.deleted_by_users || !msg.deleted_by_users.includes(user.id)
      );
      setMessages(filteredMessages as Message[]);

      // Получаем участников для текущей беседы
      const { data: participantsData, error: participantsError } = await supabase
        .from('conversation_participants')
        .select('*, profiles(id, first_name, last_name, avatar_url)')
        .eq('conversation_id', conversationId);

      if (participantsError) throw participantsError;
      setParticipants(participantsData as ConversationParticipant[]);

    } catch (err: any) {
      console.error('Ошибка загрузки сообщений или участников:', err);
      setError(err.message || 'Не удалось загрузить сообщения или участников.');
      showError(err.message || 'Не удалось загрузить сообщения или участников.');
    } finally {
      setIsLoading(false);
    }
  }, [conversationId, user]);

  useEffect(() => {
    if (!conversationId) {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      setMessages([]);
      setParticipants([]);
      setIsLoading(false);
      return;
    }

    // Очищаем предыдущий канал, если он существует и относится к другой беседе
    if (channelRef.current && channelRef.current.topic !== `realtime:public:messages:conversation_id=eq.${conversationId}`) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    fetchMessagesAndParticipants(); // Вызываем новую функцию

    // Настраиваем новый канал Realtime, если его нет
    if (!channelRef.current) {
      const channel = supabase
        .channel(`chat_room_display_${conversationId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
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

                  if (!user || !newMessage.deleted_by_users || !newMessage.deleted_by_users.includes(user.id)) {
                    setMessages((prev) => [...prev, newMessage]);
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

                    if (user && deletedByUsers.includes(user.id)) {
                      return null;
                    }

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

      channelRef.current = channel;
    }

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [fetchMessagesAndParticipants, conversationId, user]);

  const sendMessage = async (content: string) => {
    if (!user) {
      showError('Вы не авторизованы для отправки сообщений.');
      return;
    }
    if (!conversationId) {
      showError('Выберите беседу для отправки сообщения.');
      return;
    }
    if (!content.trim()) {
      showError('Сообщение не может быть пустым.');
      return;
    }

    try {
      const { data, error: insertError } = await supabase
        .from('messages')
        .insert({ sender_id: user.id, conversation_id: conversationId, content: content.trim() })
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)')
        .single();

      if (insertError) throw insertError;

      // Обновляем last_message_at для беседы
      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', conversationId);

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
    } catch (err: any) {
      console.error('Ошибка удаления сообщения для всех:', err);
      showError(err.message || 'Не удалось удалить сообщение для всех.');
    }
  };

  const markConversationAsRead = useCallback(async (messageId: string) => {
    if (!user || !conversationId) return;

    try {
      // Обновляем last_read_message_id для текущего пользователя в этой беседе
      const { error } = await supabase
        .from('conversation_participants')
        .update({ last_read_message_id: messageId })
        .eq('conversation_id', conversationId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Ошибка при отметке сообщения как прочитанного:', error);
      }
    } catch (err) {
      console.error('Исключение при отметке сообщения как прочитанного:', err);
    }
  }, [user, conversationId]);

  return { messages, isLoading, error, sendMessage, deleteMessageForSelf, deleteMessageForAll, markConversationAsRead, participants };
};