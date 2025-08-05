import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Conversation, ConversationParticipant, Profile, Message } from '@/types';
import { showError, showSuccess } from '@/utils/toast';
import { useAuth } from '@/components/Auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RealtimeChannel } from '@supabase/supabase-js';

export const useConversations = (isMessengerPage: boolean = false) => { // Добавлен параметр isMessengerPage
  const { user, profile: myProfile } = useAuth();
  const queryClient = useQueryClient();
  const channelRef = useRef<RealtimeChannel | null>(null);

  const { data: conversations = [], isLoading, error } = useQuery<Conversation[]>({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      if (!user) {
        console.log("useConversations: User not authenticated, returning empty array.");
        return [];
      }

      // Шаг 1: Получаем все записи об участии текущего пользователя в беседах
      const { data: participantEntries, error: participantsError } = await supabase
        .from('conversation_participants')
        .select('conversation_id, last_read_message_id')
        .eq('user_id', user.id);

      if (participantsError) {
        console.error("useConversations: Error fetching participant entries:", participantsError);
        throw participantsError;
      }
      console.log("useConversations: Fetched participant entries:", participantEntries);

      const conversationIds = participantEntries.map(p => p.conversation_id);
      if (conversationIds.length === 0) {
        console.log("useConversations: No conversation IDs found for user, returning empty array.");
        return [];
      }

      // Шаг 2: Получаем детали всех этих бесед
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds);

      if (conversationsError) {
        console.error("useConversations: Error fetching conversations data:", conversationsError);
        throw conversationsError;
      }
      console.log("useConversations: Fetched conversations data:", conversationsData);

      const fetchedConversations: Conversation[] = [];

      for (const conv of conversationsData) {
        // Шаг 3: Для каждой беседы получаем всех её участников и их профили
        const { data: allParticipants, error: allParticipantsError } = await supabase
          .from('conversation_participants')
          .select('*, profiles(id, first_name, last_name, avatar_url)')
          .eq('conversation_id', conv.id);

        if (allParticipantsError) {
          console.error(`useConversations: Error fetching participants for conversation ${conv.id}:`, allParticipantsError);
          continue;
        }
        console.log(`useConversations: Participants for ${conv.id}:`, allParticipants);

        conv.participants = allParticipants as ConversationParticipant[];

        // Определяем отображаемое имя и аватар
        if (conv.type === 'direct') {
          const otherParticipant = conv.participants.find(p => p.user_id !== user.id);
          if (otherParticipant?.profiles) {
            conv.display_name = otherParticipant.profiles.first_name || otherParticipant.profiles.last_name || 'Неизвестный';
            conv.display_avatar_url = otherParticipant.profiles.avatar_url;
          } else {
            conv.display_name = 'Прямой чат';
            conv.display_avatar_url = null;
          }
        } else { // group chat
          conv.display_name = conv.name || 'Групповой чат';
          conv.display_avatar_url = null;
        }

        // Шаг 4: Получаем последнее сообщение для определения last_message_at и unread_count
        const { data: lastMessage, error: lastMessageError } = await supabase
          .from('messages')
          .select('id, created_at')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (lastMessageError && lastMessageError.code !== 'PGRST116') {
          console.error(`useConversations: Error fetching last message for conversation ${conv.id}:`, lastMessageError);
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
                .neq('sender_id', user.id);

            if (unreadError) {
                console.error('useConversations: Error fetching unread messages:', unreadError);
            } else {
                unreadCount = unreadMessages?.length || 0;
            }
        }
        conv.unread_count = unreadCount;
        conv.last_message_at = lastMessage?.created_at || conv.created_at;
        
        fetchedConversations.push(conv);
      }

      // Сортируем беседы по времени последнего сообщения
      const sortedConversations = fetchedConversations.sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
      console.log("useConversations: Final sorted conversations:", sortedConversations);
      return sortedConversations;
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5,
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
          async (payload) => { // Сделано async для получения профиля отправителя
            // Инвалидируем запрос бесед для обновления last_message_at и счетчиков непрочитанных сообщений
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });

            // Проверяем, нужно ли показывать уведомление
            if (!isMessengerPage && payload.new.sender_id !== user.id) {
              // Получаем профиль отправителя для уведомления
              const { data: senderProfile, error: profileError } = await supabase
                .from('profiles')
                .select('first_name, last_name')
                .eq('id', payload.new.sender_id)
                .single();

              const senderName = senderProfile?.first_name || senderProfile?.last_name || 'Новое сообщение';
              showSuccess(`${senderName}: ${payload.new.content}`, {
                duration: 5000, // Уведомление будет видно 5 секунд
                action: {
                  label: 'Открыть чат',
                  onClick: () => window.location.href = '/messenger', // Переход на страницу мессенджера
                },
              });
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
  }, [user, queryClient, isMessengerPage]); // Добавлен isMessengerPage в зависимости

  const createDirectConversation = useCallback(async (otherUserId: string) => {
    if (!user) throw new Error("Пользователь не авторизован");
    console.log("Attempting to create direct conversation. Current user ID:", user.id);
    if (user.id === otherUserId) throw new Error("Нельзя создать прямой чат с самим собой.");

    // Проверяем, существует ли уже прямой чат
    const { data: existingParticipants, error: existingError } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .in('user_id', [user.id, otherUserId]);

    if (existingError) {
      console.error("createDirectConversation: Error fetching existing participant entries:", existingError);
      throw existingError;
    }
    console.log("createDirectConversation: existingParticipants check result:", existingParticipants);

    const conversationCounts: Record<string, number> = {};
    existingParticipants.forEach(p => {
      conversationCounts[p.conversation_id] = (conversationCounts[p.conversation_id] || 0) + 1;
    });
    console.log("createDirectConversation: conversationCounts:", conversationCounts);

    for (const convId in conversationCounts) {
      if (conversationCounts[convId] === 2) { // Найдена беседа с обоими участниками
        console.log("createDirectConversation: Found potential existing conversation ID:", convId);
        const { data: existingConversation, error: convoTypeError } = await supabase
          .from('conversations')
          .select('id, type')
          .eq('id', convId)
          .eq('type', 'direct')
          .single();
        
        if (convoTypeError && convoTypeError.code !== 'PGRST116') {
          console.error("createDirectConversation: Error fetching existing conversation type:", convoTypeError);
          throw convoTypeError;
        }

        if (existingConversation) {
          console.log("createDirectConversation: Found existing direct conversation:", existingConversation);
          showSuccess('Прямой чат с этим пользователем уже существует.');
          return existingConversation.id;
        } else {
          console.log("createDirectConversation: Found participant entries but no matching direct conversation in 'conversations' table for ID:", convId);
        }
      }
    }
    console.log("createDirectConversation: No existing direct conversation found, proceeding to create new.");

    // Создаем новую прямую беседу
    const { data: newConversationRows, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'direct' })
      .select('id');

    if (convoError) {
      console.error("createDirectConversation: Error inserting new conversation:", convoError);
      throw convoError;
    }
    if (!newConversationRows || newConversationRows.length === 0) {
      console.error("createDirectConversation: No data returned after inserting new conversation.");
      throw new Error("Не удалось создать новую беседу: нет данных о беседе.");
    }

    const newConversationId = newConversationRows[0].id;
    console.log("createDirectConversation: Successfully created new conversation with ID:", newConversationId);

    // Добавляем участников
    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert([
        { conversation_id: newConversationId, user_id: user.id },
        { conversation_id: newConversationId, user_id: otherUserId }
      ]);

    if (participantsError) {
      console.error("createDirectConversation: Error inserting participants:", participantsError);
      throw participantsError;
    }
    console.log("createDirectConversation: Successfully inserted participants for conversation ID:", newConversationId);

    queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    showSuccess('Прямой чат создан.');
    return newConversationId;
  }, [user, queryClient]);

  const createGroupConversation = useCallback(async (name: string, participantIds: string[]) => {
    if (!user) throw new Error("Пользователь не авторизован");
    console.log("Attempting to create group conversation. Current user ID:", user.id);
    if (!name.trim()) throw new Error("Название группы не может быть пустым.");
    
    const finalParticipantIds = Array.from(new Set([...participantIds, user.id]));
    if (finalParticipantIds.length < 2) throw new Error("Групповой чат должен иметь как минимум двух участников.");

    const { data: newConversationRows, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'group', name: name.trim() })
      .select('id');

    if (convoError) {
      console.error("createGroupConversation: Error inserting new conversation:", convoError);
      throw convoError;
    }
    if (!newConversationRows || newConversationRows.length === 0) {
      console.error("createGroupConversation: No data returned after inserting new conversation.");
      throw new Error("Не удалось создать новую беседу: нет данных о беседе.");
    }

    const newConversationId = newConversationRows[0].id;
    console.log("createGroupConversation: Successfully created new conversation with ID:", newConversationId);

    const participantsToInsert = finalParticipantIds.map(pId => ({
      conversation_id: newConversationId,
      user_id: pId
    }));

    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert(participantsToInsert);

    if (participantsError) {
      console.error("createGroupConversation: Error inserting participants:", participantsError);
      throw participantsError;
    }
    console.log("createGroupConversation: Successfully inserted participants for conversation ID:", newConversationId);

    queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    showSuccess('Групповой чат создан.');
    return newConversationId;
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