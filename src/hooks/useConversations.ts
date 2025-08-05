import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Conversation, ConversationParticipant, Profile, Message } from '@/types';
import { showError } from '@/utils/toast';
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

      const { data: participantsData, error: participantsError } = await supabase
        .from('conversation_participants')
        .select('*, conversations(*), profiles(*)')
        .eq('user_id', user.id);

      if (participantsError) throw participantsError;

      const fetchedConversations: Conversation[] = [];

      for (const participant of participantsData) {
        const conversation = participant.conversations as Conversation;
        if (!conversation) continue;

        // Fetch all participants for this conversation
        const { data: allParticipants, error: allParticipantsError } = await supabase
          .from('conversation_participants')
          .select('*, profiles(*)')
          .eq('conversation_id', conversation.id);

        if (allParticipantsError) {
          console.error(`Error fetching participants for conversation ${conversation.id}:`, allParticipantsError);
          continue;
        }

        conversation.participants = allParticipants as ConversationParticipant[];

        // Determine display name and avatar
        if (conversation.type === 'direct') {
          const otherParticipant = conversation.participants.find(p => p.user_id !== user.id);
          if (otherParticipant?.profiles) {
            conversation.display_name = otherParticipant.profiles.first_name || otherParticipant.profiles.email || 'Неизвестный';
            conversation.display_avatar_url = otherParticipant.profiles.avatar_url;
          } else {
            conversation.display_name = 'Прямой чат';
            conversation.display_avatar_url = null;
          }
        } else { // group chat
          conversation.display_name = conversation.name || 'Групповой чат';
          conversation.display_avatar_url = null; // Group chats don't have a single avatar
        }

        // Fetch last message and unread count
        const { data: lastMessage, error: lastMessageError } = await supabase
          .from('messages')
          .select('id, created_at')
          .eq('conversation_id', conversation.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (lastMessageError && lastMessageError.code !== 'PGRST116') { // PGRST116 means no row found
          console.error(`Error fetching last message for conversation ${conversation.id}:`, lastMessageError);
        }
        
        // Calculate unread count
        let unreadCount = 0;
        if (lastMessage) {
            const { data: unreadMessages, error: unreadError } = await supabase
                .from('messages')
                .select('id')
                .eq('conversation_id', conversation.id)
                .gt('created_at', participant.last_read_message_id ? (await supabase.from('messages').select('created_at').eq('id', participant.last_read_message_id).single()).data?.created_at || '1970-01-01T00:00:00Z' : '1970-01-01T00:00:00Z')
                .neq('sender_id', user.id); // Don't count messages sent by self as unread

            if (unreadError) {
                console.error('Error fetching unread messages:', unreadError);
            } else {
                unreadCount = unreadMessages?.length || 0;
            }
        }
        conversation.unread_count = unreadCount;
        
        fetchedConversations.push(conversation);
      }

      // Sort conversations by last message time
      return fetchedConversations.sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  useEffect(() => {
    if (!user) {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      return;
    }

    // Subscribe to changes in conversations and conversation_participants
    if (!channelRef.current) {
      const channel = supabase
        .channel('conversations_tracker')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'conversations' },
          (payload) => {
            console.log('Conversation change:', payload);
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'conversation_participants' },
          (payload) => {
            console.log('Participant change:', payload);
            queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages' },
          (payload) => {
            // Invalidate conversations query to update last_message_at and unread counts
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

    // Check if a direct conversation already exists
    const { data: existingConversations, error: existingError } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', user.id);

    if (existingError) throw existingError;

    const myConversationIds = existingConversations.map(p => p.conversation_id);

    const { data: otherUserConversations, error: otherError } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', otherUserId)
      .in('conversation_id', myConversationIds);

    if (otherError) throw otherError;

    const commonConversationIds = otherUserConversations.map(p => p.conversation_id);

    if (commonConversationIds.length > 0) {
      // Check if any of these common conversations are direct chats
      const { data: directConvos, error: directConvosError } = await supabase
        .from('conversations')
        .select('id, type')
        .in('id', commonConversationIds)
        .eq('type', 'direct');

      if (directConvosError) throw directConvosError;

      if (directConvos && directConvos.length > 0) {
        showSuccess('Прямой чат с этим пользователем уже существует.');
        return directConvos[0].id; // Return existing conversation ID
      }
    }

    // Create new direct conversation
    const { data: newConversation, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'direct' })
      .select()
      .single();

    if (convoError) throw convoError;

    // Add participants
    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert([
        { conversation_id: newConversation.id, user_id: user.id },
        { conversation_id: newConversation.id, user_id: otherUserId }
      ]);

    if (participantsError) throw participantsError;

    queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    showSuccess('Прямой чат создан.');
    return newConversation.id;
  }, [user, queryClient]);

  const createGroupConversation = useCallback(async (name: string, participantIds: string[]) => {
    if (!user) throw new Error("Пользователь не авторизован");
    if (!name.trim()) throw new Error("Название группы не может быть пустым.");
    if (!participantIds.includes(user.id)) {
      participantIds.push(user.id); // Ensure current user is always a participant
    }
    if (participantIds.length < 2) throw new Error("Групповой чат должен иметь как минимум двух участников.");

    const { data: newConversation, error: convoError } = await supabase
      .from('conversations')
      .insert({ type: 'group', name: name.trim() })
      .select()
      .single();

    if (convoError) throw convoError;

    const participantsToInsert = participantIds.map(pId => ({
      conversation_id: newConversation.id,
      user_id: pId
    }));

    const { error: participantsError } = await supabase
      .from('conversation_participants')
      .insert(participantsToInsert);

    if (participantsError) throw participantsError;

    queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    showSuccess('Групповой чат создан.');
    return newConversation.id;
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
        // Optimistically update the unread count in the cache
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