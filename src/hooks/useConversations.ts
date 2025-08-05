import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Conversation, ConversationParticipant, Profile, Message } from '@/types';
import { showError, showSuccess } from '@/utils/toast';
import { useAuth } from '@/components/Auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RealtimeChannel } from '@supabase/supabase-js';

export const useConversations = () => {
  const { user, profile: myProfile } = useAuth();
  const queryClient = useQueryClient();
  const channelRef = useRef<RealtimeChannel | null>(null);

  const { data: conversations = [], isLoading, error } = useQuery<Conversation[]>({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Шаг 1: Получаем все записи об участии текущего пользователя в беседах
      const { data: participantEntries, error: participantsError } = await supabase
        .from('conversation_participants')
        .select('conversation_id, last_read_message_id')
        .eq('user_id', user.id);

      if (participantsError) throw participantsError;

      const conversationIds = participantEntries.map(p => p.conversation_id);
      if (conversationIds.length === 0) return [];

      // Шаг 2: Получаем детали всех этих бесед
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds);

      if (conversationsError) throw conversationsError;

      const fetchedConversations: Conversation[] = [];

      for (const conv of conversationsData) {
        // Шаг 3: Для каждой беседы получаем всех её участников и их профили
        const { data: allParticipants, error: allParticipantsError } = await supabase
          .from('conversation_participants')
          .select('*, profiles(id, first_name, last_name, avatar_url, email)') // Явно указываем поля профиля
          .eq('conversation_id', conv.id);

        if (allParticipantsError) {
          console.error(`Error fetching participants for conversation ${conv.id}:`, allParticipantsError);
          continue;
        }

        conv.participants = allParticipants as ConversationParticipant[];

        // Определяем отображаемое имя и аватар
        if (conv.type === 'direct') {
          const otherParticipant = conv.participants.find(p => p.user_id !== user.id);
          if (otherParticipant?.profiles) {
            conv.display_name = otherParticipant.profiles.first_name || otherParticipant.profiles.email || 'Неизвестный';
            conv.display_avatar_url = otherParticipant.profiles.avatar_url;
          } else {
            conv.display_name = 'Прямой чат';
            conv.display_avatar_url = null;
          }
        } else { // group chat
          conv.display_name = conv.name || 'Групповой чат';
          conv.display_avatar_url = null; // Групповые чаты не имеют единого аватара
        }

        // Шаг 4: Получаем последнее сообщение для определения last_message_at и unread_count
        const { data: lastMessage, error: lastMessageError } = await supabase
          .from('messages')
          .select('id, created_at')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (lastMessageError && lastMessageError.code !== 'PGRST116') { // PGRST116 означает, что строка не найдена
          console.error(`Error fetching last message for conversation ${conv.id}:`, lastMessageError);
        }
        
        // Вычисляем количество непрочитанных сообщений
        let unreadCount = 0;
        const currentUserParticipantEntry = participantEntries.find(p => p.conversation_id === conv.id);
        if (lastMessage && currentUserParticipantEntry) {
            const lastReadMessageCreatedAt = currentUserParticipantEntry.last_read_message_id
                ? (await supabase.from('messages').select('created_at').eq('id', currentUserParticipantEntry.last_read_message_id).single()).data?.created_at || '1970-01-01T00:00:00Z'
                : '1970-01-01T00:00:00Z';

            const { data: unreadMessages, error: unreadError } = await supabase
                .from('messages')
                .select('id')
                .eq('conversation_id', conv.id)
                .gt('created_at', lastReadMessageCreatedAt)
                .neq('sender_id', user.id); // Не учитываем сообщения, отправленные самим собой, как непрочитанные

            if (unreadError) {
                console.error('Error fetching unread messages:', unreadError);
            } else {
                unreadCount = unreadMessages?.length || 0;
            }
        }
        conv.unread_count = unreadCount;
        conv.last_message_at = lastMessage?.created_at || conv.created_at; // Используем created_at беседы, если нет сообщений
        
        fetchedConversations.push(conv);
      }

      // Сортируем беседы по времени последнего сообщения
      return fetchedConversations.sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 минут
  });

  useEffect(() => {
    if (!user) {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      return;
    }

    // Подписываемся на изменения в conversations и conversation_participants
    if (!channelRef.current) {
      const channel = supabase
        .channel('conversations_tracker')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'conversations' },
          (payload) => {
            console.log('Conversation change (realtime):', payload);
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'conversation_participants' },
          (payload) => {
            console.log('Participant change (realtime):', payload);
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages' },
          (payload) => {
            // Инвалидируем запрос бесед для обновления last_message_at и счетчиков непрочитанных сообщений
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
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
  }, [user, queryClient]);

  const createDirectConversation = useCallback(async (otherUserId: string) => {
    if (!user) throw new Error("Пользователь не авторизован");
    if (user.id === otherUserId) throw new Error("Нельзя создать прямой чат с самим собой.");

    // Проверяем, существует ли уже прямой чат
    const { data: existingParticipants, error: existingError } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .in('user_id', [user.id, otherUserId]);

    if (existingError) throw existingError;

    const conversationCounts: Record<string, number> = {};
    existingParticipants.forEach(p => {
      conversationCounts[p.conversation_id] = (conversationCounts[p.conversation_id] || 0) + 1;
    });

    for (const convId in conversationCounts) {
      if (conversationCounts[convId] === 2) { // Найдена беседа с обоими участниками
        const { data: existingConversation, error: convoTypeError } = await supabase
          .from('conversations')
          .select('id, type')
          .eq('id', convId)
          .eq('type', 'direct')
          .single();
        
        if (convoTypeError && convoTypeError.code !== 'PGRST116') throw convoTypeError;

        if (existingConversation) {
          showSuccess('Прямой чат с этим пользователем уже существует.');
          return existingConversation.id;
        }
      }
    }

    // Создаем новую прямую беседу
    const { data: newConversationData, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'direct' })
      .select('id') // Выбираем только ID, чтобы избежать проблем с RLS на полных данных
      .single();

    if (convoError) throw convoError;
    if (!newConversationData) throw new Error("Не удалось создать новую беседу: нет данных о беседе.");

    const newConversationId = newConversationData.id;

    // Добавляем участников
    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert([
        { conversation_id: newConversationId, user_id: user.id },
        { conversation_id: newConversationId, user_id: otherUserId }
      ]);

    if (participantsError) throw participantsError;

    // Теперь, когда участники добавлены, можно безопасно получить полную информацию о беседе
    const { data: fetchedConversation, error: fetchConvoError } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', newConversationId)
      .single();

    if (fetchConvoError) throw fetchConvoError;
    if (!fetchedConversation) throw new Error("Не удалось получить созданную беседу после добавления участников.");

    queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    showSuccess('Прямой чат создан.');
    return fetchedConversation.id;
  }, [user, queryClient]);

  const createGroupConversation = useCallback(async (name: string, participantIds: string[]) => {
    if (!user) throw new Error("Пользователь не авторизован");
    if (!name.trim()) throw new Error("Название группы не может быть пустым.");
    
    const finalParticipantIds = Array.from(new Set([...participantIds, user.id])); // Убедимся, что текущий пользователь включен и нет дубликатов
    if (finalParticipantIds.length < 2) throw new Error("Групповой чат должен иметь как минимум двух участников.");

    const { data: newConversationData, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'group', name: name.trim() })
      .select('id') // Выбираем только ID
      .single();

    if (convoError) throw convoError;
    if (!newConversationData) throw new Error("Не удалось создать новую беседу: нет данных о беседе.");

    const newConversationId = newConversationData.id;

    const participantsToInsert = finalParticipantIds.map(pId => ({
      conversation_id: newConversationId,
      user_id: pId
    }));

    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert(participantsToInsert);

    if (participantsError) throw participantsError;

    // Теперь, когда участники добавлены, можно безопасно получить полную информацию о беседе
    const { data: fetchedConversation, error: fetchConvoError } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', newConversationId)
      .single();

    if (fetchConvoError) throw fetchConvoError;
    if (!fetchedConversation) throw new Error("Не удалось получить созданную беседу после добавления участников.");

    queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    showSuccess('Групповой чат создан.');
    return fetchedConversation.id;
  }, [user, queryClient]);

  const markConversationAsRead = useCallback(async (conversationId: string, messageId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('conversation_participants')
        .update({ last_read_message_id: messageId })
        .eq('conversation_id', conversationId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Ошибка при отметке беседы как прочитанной:', error);
      } else {
        // Оптимистично обновляем счетчик непрочитанных сообщений в кеше
        queryClient.setQueryData(['conversations', user.id], (oldData: Conversation[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.map(conv =>
            conv.id === conversationId ? { ...conv, unread_count: 0 } : conv
          );
        });
      }
    } catch (err) {
      console.error('Исключение при отметке беседы как прочитанной:', err);
    }
  }, [user, queryClient]);

  const totalUnreadCount = useMemo(() => {
    return conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
  }, [conversations]);

  return {
    conversations,
    isLoading,
    error,
    createDirectConversation,
    createGroupConversation,
    markConversationAsRead,
    totalUnreadCount,
  };
};