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
        console.log("useConversations (queryFn): User not authenticated, returning empty array.");
        return [];
      }

      console.log("useConversations (queryFn): Fetching participant entries for user:", user.id);
      const { data: participantEntries, error: participantsError } = await supabase
        .from('conversation_participants')
        .select('conversation_id, last_read_message_id')
        .eq('user_id', user.id);

      if (participantsError) {
        console.error("useConversations (queryFn): Error fetching participant entries:", participantsError);
        throw participantsError;
      }
      console.log("useConversations (queryFn): Fetched participant entries:", participantEntries);

      const conversationIds = participantEntries.map(p => p.conversation_id);
      if (conversationIds.length === 0) {
        console.log("useConversations (queryFn): No participant entries found, returning empty conversations array.");
        return [];
      }

      console.log("useConversations (queryFn): Fetching conversations data for IDs:", conversationIds);
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds);

      if (conversationsError) {
        console.error("useConversations (queryFn): Error fetching conversations data:", conversationsError);
        throw conversationsError;
      }
      console.log("useConversations (queryFn): Fetched raw conversations data:", conversationsData);

      const fetchedConversations: Conversation[] = [];

      for (const conv of conversationsData) {
        console.log(`useConversations (queryFn): Processing conversation ${conv.id}`);
        const { data: allParticipants, error: allParticipantsError } = await supabase
          .from('conversation_participants')
          .select('*, profiles(id, first_name, last_name, avatar_url)')
          .eq('conversation_id', conv.id);

        if (allParticipantsError) {
          console.error(`useConversations (queryFn): Error fetching participants for conversation ${conv.id}:`, allParticipantsError);
          continue;
        }
        conv.participants = allParticipants as ConversationParticipant[];

        if (conv.type === 'direct') {
          const otherParticipant = conv.participants.find(p => p.user_id !== user.id);
          if (otherParticipant?.profiles) {
            conv.display_name = otherParticipant.profiles.first_name || otherParticipant.profiles.last_name || 'Неизвестный';
            conv.display_avatar_url = otherParticipant.profiles.avatar_url;
          } else {
            conv.display_name = conv.name || 'Прямой чат';
            conv.display_avatar_url = null;
          }
        } else {
          conv.display_name = conv.name || 'Групповой чат';
          conv.display_avatar_url = null;
        }

        console.log(`useConversations (queryFn): Fetching last message for conversation ${conv.id}`);
        const { data: lastMessage, error: lastMessageError } = await supabase
          .from('messages')
          .select('id, created_at, sender_id, content') // Добавил content для тоста
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (lastMessageError && lastMessageError.code !== 'PGRST116') {
          console.error(`useConversations (queryFn): Error fetching last message for conversation ${conv.id}:`, lastMessageError);
        }
        
        let unreadCount = 0;
        const currentUserParticipantEntry = participantEntries.find(p => p.conversation_id === conv.id);
        if (lastMessage && currentUserParticipantEntry) {
            const lastReadMessageId = currentUserParticipantEntry.last_read_message_id;
            let lastReadMessageCreatedAt = '1970-01-01T00:00:00Z'; // Default to epoch if no message read

            if (lastReadMessageId) {
                console.log(`useConversations (queryFn): Fetching created_at for last read message ID: ${lastReadMessageId}`);
                const { data: readMessageData, error: readMessageError } = await supabase
                    .from('messages')
                    .select('created_at')
                    .eq('id', lastReadMessageId)
                    .single();
                if (readMessageError && readMessageError.code !== 'PGRST116') {
                    console.error(`useConversations (queryFn): Error fetching last read message created_at for ${lastReadMessageId}:`, readMessageError);
                } else if (readMessageData) {
                    lastReadMessageCreatedAt = readMessageData.created_at;
                }
            }
            console.log(`useConversations (queryFn): Conversation ${conv.id}, lastReadMessageId: ${lastReadMessageId}, lastReadMessageCreatedAt: ${lastReadMessageCreatedAt}`);

            console.log(`useConversations (queryFn): Counting unread messages for conversation ${conv.id} since ${lastReadMessageCreatedAt}`);
            const { data: unreadMessages, error: unreadError } = await supabase
                .from('messages')
                .select('id')
                .eq('conversation_id', conv.id)
                .gt('created_at', lastReadMessageCreatedAt)
                .neq('sender_id', user.id); // Only count messages from others

            if (unreadError) {
                console.error('useConversations (queryFn): Error fetching unread messages:', unreadError);
            } else {
                unreadCount = unreadMessages?.length || 0;
                console.log(`useConversations (queryFn): Conversation ${conv.id} has ${unreadCount} unread messages.`);
            }
        }
        conv.unread_count = unreadCount;
        conv.last_message_at = lastMessage?.created_at || conv.created_at;
        console.log(`useConversations (queryFn): Conversation ${conv.id} final unread_count: ${conv.unread_count}`);
        fetchedConversations.push(conv);
      }

      const sortedConversations = fetchedConversations.sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
      console.log("useConversations (queryFn): Fetched and sorted conversations:", sortedConversations);
      return sortedConversations;
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    console.log("useConversations useEffect triggered. User:", user?.id);
    if (!user) {
      console.log("useConversations (useEffect realtime): User not authenticated. Unsubscribing from channel.");
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      return;
    }

    // Only re-subscribe if the channel doesn't exist or the user changes
    // We check the topic to ensure it's the correct channel for this hook
    if (channelRef.current && channelRef.current.topic === 'conversations_tracker') {
        console.log("useConversations (useEffect realtime): Channel already exists and is correct. Skipping re-subscription.");
        return;
    }

    if (channelRef.current) {
      console.log("useConversations (useEffect realtime): Existing channel found but topic is different. Removing and re-subscribing.");
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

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
        { event: '*', schema: 'public', table: 'conversation_participants', filter: `user_id=eq.${user.id}` },
        (payload) => {
          console.log('Realtime: Participant change (conversation_participants table):', payload);
          queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        async (payload) => {
          console.log('Realtime: NEW MESSAGE INSERTED EVENT RECEIVED:', payload);
          // Invalidate queries to re-fetch conversations and update unread counts
          queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });

          // Check if the message is from another user and we are not on the messenger page
          // isMessengerPage is passed as a prop, so its value is stable within this effect's closure
          console.log(`Realtime: Toast check - sender_id: ${payload.new.sender_id}, user.id: ${user.id}, isMessengerPage: ${isMessengerPage}`);
          if (payload.new.sender_id !== user.id && !isMessengerPage) {
            console.log('Realtime: Conditions met for showing toast notification. Attempting to show toast.');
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
            console.log('Realtime: Not showing toast. Sender is current user or on messenger page.');
          }
        }
      )
      .subscribe();

    channelRef.current = channel;
    console.log("useConversations (useEffect realtime): Subscribed to realtime changes.");

    return () => {
      if (channelRef.current) {
        console.log("useConversations (useEffect cleanup): Unsubscribing from channel.");
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [user, queryClient]); // Removed isMessengerPage from dependencies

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
    console.log(`markConversationAsRead: Attempting to mark conv ${conversationId} as read up to message ${messageId} for user ${user.id}`);

    try {
      const { error } = await supabase
        .from('conversation_participants')
        .update({ last_read_message_id: messageId })
        .eq('conversation_id', conversationId)
        .eq('user_id', user.id);

      if (error) {
        console.error('markConversationAsRead: Ошибка при отметке беседы как прочитанной:', error);
      } else {
        console.log(`markConversationAsRead: Successfully updated last_read_message_id for conv ${conversationId}. Invalidating queries.`);
        queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
      }
    } catch (err) {
      console.error('markConversationAsRead: Исключение при отметке беседы как прочитанной:', err);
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
    const count = conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
    console.log("useConversations (useMemo): Calculated total unread count:", count);
    return count;
  }, [conversations]);

  return {
    conversations,
    isLoading,
    error,
    createDirectConversation,
    isCreatingDirectConversation: false,
    createGroupConversation,
    isCreatingGroupConversation: false,
    markConversationAsRead,
    deleteConversation,
    totalUnreadCount,
  };
};