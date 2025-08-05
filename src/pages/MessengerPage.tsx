import { useState, useEffect, useMemo } from 'react';
import { useMessages } from '@/hooks/useMessages';
import { MessagesDisplay } from '@/components/messenger/MessagesDisplay';
import { MessageInput } from '@/components/messenger/MessageInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useConversations } from '@/hooks/useConversations';
import { ConversationList } from '@/components/messenger/ConversationList';
import { ConversationHeader } from '@/components/messenger/ConversationHeader';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { NewConversationDialog } from '@/components/messenger/NewConversationDialog';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function MessengerPage() {
  const { conversations, isLoading: isLoadingConversations, markConversationAsRead, deleteConversation } = useConversations(true);
  const isMobile = useIsMobile();

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [isNewConversationDialogOpen, setIsNewConversationDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [conversationToDeleteId, setConversationToDeleteId] = useState<string | null>(null);

  const {
    messages,
    isLoading: isLoadingMessages,
    error: messagesError,
    sendMessage,
    deleteMessageForSelf,
    deleteMessageForAll,
    participants,
  } = useMessages(selectedConversationId);

  useEffect(() => {
    if (!isLoadingConversations && conversations.length > 0 && !selectedConversationId) {
      const generalChat = conversations.find(conv => conv.id === '00000000-0000-0000-0000-000000000000');
      if (generalChat) {
        setSelectedConversationId(generalChat.id);
      } else {
        setSelectedConversationId(conversations[0].id);
      }
    } else if (!isLoadingConversations && conversations.length === 0 && selectedConversationId) {
      setSelectedConversationId(null);
    }
  }, [conversations, isLoadingConversations, selectedConversationId]);

  useEffect(() => {
    if (selectedConversationId && messages.length > 0) {
      const selectedConv = conversations.find(c => c.id === selectedConversationId);
      const lastMessage = messages[messages.length - 1];
      if (selectedConv && selectedConv.unread_count && selectedConv.unread_count > 0 && lastMessage.sender_id !== selectedConv.participants?.find(p => p.user_id === selectedConv.user_id)?.user_id) {
        markConversationAsRead(selectedConversationId, lastMessage.id);
      }
    }
  }, [selectedConversationId, messages, conversations, markConversationAsRead]);

  const selectedConversation = useMemo(() => {
    return conversations.find(conv => conv.id === selectedConversationId) || null;
  }, [conversations, selectedConversationId]);

  const handleConversationCreated = (newConvId: string) => {
    setSelectedConversationId(newConvId);
  };

  const handleMarkMessageAsRead = (messageId: string) => {
    if (selectedConversationId) {
      markConversationAsRead(selectedConversationId, messageId);
    }
  };

  const handleDeleteConversationClick = (convId: string) => {
    setConversationToDeleteId(convId);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteConversation = () => {
    if (conversationToDeleteId) {
      deleteConversation(conversationToDeleteId);
      setConversationToDeleteId(null);
      setIsDeleteDialogOpen(false);
    }
  };

  // ВРЕМЕННОЕ ИЗМЕНЕНИЕ ДЛЯ ДИАГНОСТИКИ
  return (
    <div className="flex-1 flex flex-col h-full bg-red-500 text-white items-center justify-center">
      <h1 className="text-4xl font-bold">Тестовая страница Мессенджера</h1>
      <p className="mt-4">Если вы видите это, значит, проблема не в корневой странице.</p>
      {isLoadingConversations && <p>Загрузка бесед...</p>}
    </div>
  );
  // КОНЕЦ ВРЕМЕННОГО ИЗМЕНЕНИЯ
}