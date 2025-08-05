import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Conversation, ConversationParticipant, Profile, Message } from '@/types';
import { showError, showSuccess } from '@/utils/toast';
import { useAuth } from '@/components/Auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RealtimeChannel } from '@supabase/supabase-js';

export const useConversations = (isMessengerPage: boolean = false) => {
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

      const { data: participantEntries, error: participantsError } = await supabase
        .from('conversation_participants')
        .select('conversation_id, last_read_message_id')
        .eq('user_id', user.id);

      if (participantsError) {
        console.error("useConversations: Error fetching participant entries:", participantsError);
        throw participantsError;
      }

      const conversationIds = participantEntries.map(p => p.conversation_id);
      if (conversationIds.length === 0) {
        return [];
      }

      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds);

      if (conversationsError) {
        console.error("useConversations: Error fetching conversations data:", conversationsError);
        throw conversationsError;
      }

      const fetchedConversations: Conversation[] = [];

      for (const conv of conversationsData) {
        const { data: allParticipants, error: allParticipantsError } = await supabase
          .from('conversation_participants')
          .select('*, profiles(id, first_name, last_name, avatar_url)')
          .eq('conversation_id', conv.id);

        if (allParticipantsError) {
          console.error(`useConversations: Error fetching participants for conversation ${conv.id}:`, allParticipantsError);
          continue;
        }
        conv.participants = allParticipants as ConversationParticipant[];

        if (conv.type === 'direct') {
          const otherParticipant = conv.participants.find(p => p.user_id !== user.id);
          if (otherParticipant?.profiles) {
            conv.display_name = otherParticipant.profiles.first_name || otherParticipant.profiles.last_name || 'Неизвестный';
            conv.display_avatar_url = otherParticipant.profiles.avatar_url;
          } else {
            conv.display_name = 'Прямой чат';
            conv.display_avatar_url = null;
          }
        } else {
          conv.display_name = conv.name || 'Групповой чат';
          conv.display_avatar_url = null;
        }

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

      const sortedConversations = fetchedConversations.sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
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

    if (!channelRef.current) {
      const channel = supabase
        .channel('conversations_tracker')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'conversations' },
          (payload) => {
            console.log('Realtime: Conversation change (conversations table):', payload);
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'conversation_participants' },
          (payload) => {
            console.log('Realtime: Participant change (conversation_participants table):', payload);
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages' },
          async (payload) => {
            console.log('Realtime: New message inserted:', payload);
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });

            if (!isMessengerPage && payload.new.sender_id !== user.id) {
              console.log('Realtime: Showing toast notification for new message.');
              const { data: senderProfile, error: profileError } = await supabase
                .from('profiles')
                .select('first_name, last_name')
                .eq('id', payload.new.sender_id)
                .single();

              const senderName = senderProfile?.first_name || senderProfile?.last_name || 'Новое сообщение';
              showSuccess(`${senderName}: ${payload.new.content}`, {
                duration: 5000,
                action: {
                  label: 'Открыть чат',
                  onClick: () => window.location.href = '/messenger',
                },
              });
            } else {
              console.log('Realtime: Not showing toast. isMessengerPage:', isMessengerPage, 'sender_id matches user:', payload.new.sender_id === user.id);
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
  }, [user, queryClient, isMessengerPage]);

  const createDirectConversation = useCallback(async (otherUserId: string) => {
    if (!user) throw new Error("Пользователь не авторизован");
    if (user.id === otherUserId) throw new Error("Нельзя создать прямой чат с самим собой.");

    const { data: existingParticipants, error: existingError } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .in('user_id', [user.id, otherUserId]);

    if (existingError) {
      throw existingError;
    }

    const conversationCounts: Record<string, number> = {};
    existingParticipants.forEach(p => {
      conversationCounts[p.conversation_id] = (conversationCounts[p.conversation_id] || 0) + 1;
    });

    for (const convId in conversationCounts) {
      if (conversationCounts[convId] === 2) {
        const { data: existingConversation, error: convoTypeError } = await supabase
          .from('conversations')
          .select('id, type')
          .eq('id', convId)
          .eq('type', 'direct')
          .single();
        
        if (convoTypeError && convoTypeError.code !== 'PGRST116') {
          throw convoTypeError;
        }

        if (existingConversation) {
          showSuccess('Прямой чат с этим пользователем уже существует.');
          return existingConversation.id;
        }
      }
    }

    const { data: newConversationRows, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'direct' })
      .select('id');

    if (convoError) {
      throw convoError;
    }
    if (!newConversationRows || newConversationRows.length === 0) {
      throw new Error("Не удалось создать новую беседу: нет данных о беседе.");
    }

    const newConversationId = newConversationRows[0].id;

    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert([
        { conversation_id: newConversationId, user_id: user.id },
        { conversation_id: newConversationId, user_id: otherUserId }
      ]);

    if (participantsError) {
      throw participantsError;
    }

    queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    showSuccess('Прямой чат создан.');
    return newConversationId;
  }, [user, queryClient]);

  const createGroupConversation = useCallback(async (name: string, participantIds: string[]) => {
    if (!user) throw new Error("Пользователь не авторизован");
    if (!name.trim()) throw new Error("Название группы не может быть пустым.");
    
    const finalParticipantIds = Array.from(new Set([...participantIds, user.id]));
    if (finalParticipantIds.length < 2) throw new Error("Групповой чат должен иметь как минимум двух участников.");

    const { data: newConversationRows, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'group', name: name.trim() })
      .select('id');

    if (convoError) {
      throw convoError;
    }
    if (!newConversationRows || newConversationRows.length === 0) {
      throw new Error("Не удалось создать новую беседу: нет данных о беседе.");
    }

    const newConversationId = newConversationRows[0].id;

    const participantsToInsert = finalParticipantIds.map(pId => ({
      conversation_id: newConversationId,
      user_id: pId
    }));

    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert(participantsToInsert);

    if (participantsError) {
      throw participantsError;
    }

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
        queryClient.invalidateQueries({ queryKey: ['conversations', user.id] }); // Принудительная инвалидация
      }
    } catch (err) {
      console.error('Исключение при отметке беседы как прочитанной:', err);
    }
  }, [user, queryClient]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    if (!user) throw new Error("Пользователь не авторизован");

    try {
      // Проверяем, является ли пользователь участником беседы
      const { data: participant, error: participantError } = await supabase
        .from('conversation_participants')
        .select('user_id')
        .eq('conversation_id', conversationId)
        .eq('user_id', user.id)
        .single();

      if (participantError || !participant) {
        throw new Error("Вы не являетесь участником этой беседы или у вас нет прав на ее удаление.");
      }

      const { error: deleteError } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId);

      if (deleteError) throw deleteError;

      queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
      showSuccess('Беседа удалена.');
    } catch (err: any) {
      console.error('Ошибка удаления беседы:', err);
      showError(err.message || 'Не удалось удалить беседу.');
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
    deleteConversation, // Добавлена новая функция
    totalUnreadCount,
  };
};