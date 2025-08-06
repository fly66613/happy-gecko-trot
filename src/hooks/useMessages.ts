import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Profile, ConversationParticipant } from '@/types';
import { showError, showSuccess } from '@/utils/toast';
import { useAuth } from '@/components/Auth';
import { RealtimeChannel } from '@supabase/supabase-js';
import { v4 as uuidv4 } from "uuid"; // Импорт uuid для уникальных имен файлов

const getFileExtension = (filename: string) => {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) {
    return '';
  }
  return filename.substring(lastDot);
};

export const useMessages = (conversationId: string | null) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [participants, setParticipants] = useState<ConversationParticipant[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const fetchMessagesAndParticipants = useCallback(async () => {
    if (!conversationId) {
      setMessages([]);
      setParticipants([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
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

    if (channelRef.current && channelRef.current.topic !== `realtime:public:messages:conversation_id=eq.${conversationId}`) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    fetchMessagesAndParticipants();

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
                    setMessages((prev) => {
                        // Проверка на дубликаты перед добавлением
                        if (prev.some(existingMsg => existingMsg.id === newMessage.id)) {
                            return prev;
                        }
                        return [...prev, newMessage];
                    });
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

  const sendMessage = async (content: string, file: File | null) => { // Изменено: добавлен file
    if (!user) {
      showError('Вы не авторизованы для отправки сообщений.');
      return;
    }
    if (!conversationId) {
      showError('Выберите беседу для отправки сообщения.');
      return;
    }
    if (!content.trim() && !file) { // Проверка, что есть либо текст, либо файл
      showError('Сообщение не может быть пустым или без файла.');
      return;
    }

    let file_url: string | null = null;
    let file_name: string | null = null;

    if (file) {
      try {
        const extension = getFileExtension(file.name);
        const storageKey = `${user.id}/${conversationId}/${uuidv4()}${extension}`; // Уникальный путь для файла
        const { error: uploadError } = await supabase.storage
          .from("chat-attachments") // Новый бакет для вложений чата
          .upload(storageKey, file, {
            cacheControl: '3600',
            upsert: false
          });
        if (uploadError) throw new Error(`Ошибка загрузки файла: ${uploadError.message}`);

        const { data: urlData } = supabase.storage
          .from("chat-attachments")
          .getPublicUrl(storageKey);
        file_url = urlData.publicUrl;
        file_name = file.name;
      } catch (uploadErr: any) {
        console.error('Ошибка при загрузке файла:', uploadErr);
        showError(`Не удалось загрузить файл: ${uploadErr.message}`);
        return; // Прерываем отправку сообщения, если файл не загружен
      }
    }

    try {
      const { data, error: insertError } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          conversation_id: conversationId,
          content: content.trim(),
          file_url, // Добавляем URL файла
          file_name, // Добавляем имя файла
        })
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)')
        .single();

      if (insertError) throw insertError;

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

  const updateMessage = async (messageId: string, newContent: string) => {
    if (!user) {
      showError('Вы не авторизованы для редактирования сообщений.');
      return;
    }
    if (!newContent.trim()) {
      showError('Сообщение не может быть пустым.');
      return;
    }

    try {
      const { data, error: updateError } = await supabase
        .from('messages')
        .update({ content: newContent.trim() })
        .eq('id', messageId)
        .eq('sender_id', user.id) // Убедимся, что редактируем только свои сообщения
        .select('*, sender_profile:profiles(id, first_name, last_name, avatar_url)')
        .single();

      if (updateError) throw updateError;

      if (data) {
        setMessages((prev) =>
          prev.map((msg) => (msg.id === data.id ? (data as Message) : msg))
        );
        showSuccess('Сообщение обновлено.');
      }
    } catch (err: any) {
      console.error('Ошибка обновления сообщения:', err);
      showError(err.message || 'Не удалось обновить сообщение.');
    }
  };

  const deleteMessageForSelf = async (messageIds: string[]) => {
    if (!user) {
      showError('Вы не авторизованы для удаления сообщений.');
      return;
    }
    try {
      for (const messageId of messageIds) {
        const { data: currentMessage, error: fetchError } = await supabase
          .from('messages')
          .select('deleted_by_users')
          .eq('id', messageId)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

        const currentDeletedByUsers = currentMessage?.deleted_by_users || [];
        if (currentDeletedByUsers.includes(user.id)) {
          continue;
        }

        const newDeletedByUsers = [...currentDeletedByUsers, user.id];

        const { error: updateError } = await supabase
          .from('messages')
          .update({ deleted_by_users: newDeletedByUsers })
          .eq('id', messageId);

        if (updateError) throw updateError;
      }
      showSuccess(`Сообщение${messageIds.length > 1 ? 'я' : ''} удалено для вас.`);
    } catch (err: any) {
      console.error('Ошибка удаления сообщения для себя:', err);
      showError(err.message || 'Не удалось удалить сообщение для себя.');
    }
  };

  const deleteMessageForAll = async (messageIds: string[]) => {
    if (!user) {
      showError('Вы не авторизованы для удаления сообщений.');
      return;
    }
    try {
      const { data: messagesToCheck, error: fetchError } = await supabase
        .from('messages')
        .select('id, sender_id, file_url') // Выбираем file_url для удаления из хранилища
        .in('id', messageIds);

      if (fetchError) throw fetchError;

      const nonOwnedMessages = messagesToCheck?.filter(msg => msg.sender_id !== user.id);
      if (nonOwnedMessages && nonOwnedMessages.length > 0) {
        showError('Вы можете удалить для всех только свои сообщения.');
        return;
      }

      // Удаляем файлы из хранилища, если они есть
      const filesToDelete = messagesToCheck
        ?.filter(msg => msg.file_url)
        .map(msg => `${user.id}/${conversationId}/${msg.file_url!.split('/').pop()}`); // Формируем путь для удаления

      if (filesToDelete && filesToDelete.length > 0) {
        const { error: storageError } = await supabase.storage
          .from('chat-attachments')
          .remove(filesToDelete);
        if (storageError) {
          console.error('Ошибка удаления файлов из хранилища:', storageError);
          // Не выбрасываем ошибку, чтобы сообщение все равно удалилось из БД
        }
      }

      const { error: deleteError } = await supabase
        .from('messages')
        .delete()
        .in('id', messageIds);

      if (deleteError) throw deleteError;
      showSuccess(`Сообщение${messageIds.length > 1 ? 'я' : ''} удалено для всех.`);
    } catch (err: any) {
      console.error('Ошибка удаления сообщения для всех:', err);
      showError(err.message || 'Не удалось удалить сообщение для всех.');
    }
  };

  return { messages, isLoading, error, sendMessage, updateMessage, deleteMessageForSelf, deleteMessageForAll, participants };
};