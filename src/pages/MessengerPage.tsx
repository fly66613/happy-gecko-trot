import { useState, useEffect, useMemo } from 'react';
import { useMessages } from '@/hooks/useMessages';
import { MessagesDisplay } from '@/components/messenger/MessagesDisplay';
import { MessageInput } from '@/components/messenger/MessageInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useUnreadMessages } from '@/components/UnreadMessagesProvider';
import { useConversations } from '@/hooks/useConversations';
import { ConversationList } from '@/components/messenger/ConversationList';
import { ConversationHeader } from '@/components/messenger/ConversationHeader';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { NewConversationDialog } from '@/components/messenger/NewConversationDialog';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { useIsMobile } from '@/hooks/use-mobile';

export default function MessengerPage() {
  const { resetUnread } = useUnreadMessages();
  const { conversations, isLoading: isLoadingConversations, markConversationAsRead } = useConversations();
  const isMobile = useIsMobile();

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [isNewConversationDialogOpen, setIsNewConversationDialogOpen] = useState(false);

  const {
    messages,
    isLoading: isLoadingMessages,
    error: messagesError,
    sendMessage,
    deleteMessageForSelf,
    deleteMessageForAll,
    markConversationAsRead: markMessageAsReadHook, // Переименовано, чтобы избежать конфликта
    participants, // Получаем участников из useMessages
  } = useMessages(selectedConversationId);

  // Отладочное сообщение: Проверяем, что загружается в conversations
  useEffect(() => {
    console.log("MessengerPage: isLoadingConversations", isLoadingConversations);
    console.log("MessengerPage: conversations", conversations);
    if (conversations.length === 0 && !isLoadingConversations) {
      console.log("MessengerPage: Нет загруженных бесед. Возможно, проблема с RLS или нет данных.");
    }
  }, [conversations, isLoadingConversations]);

  // Автоматически выбираем "Общий чат" при загрузке страницы
  useEffect(() => {
    if (!isLoadingConversations && conversations.length > 0 && !selectedConversationId) {
      const generalChat = conversations.find(conv => conv.id === '00000000-0000-0000-0000-000000000000');
      if (generalChat) {
        setSelectedConversationId(generalChat.id);
      } else {
        setSelectedConversationId(conversations[0].id); // Fallback to first conversation
      }
    }
  }, [conversations, isLoadingConversations, selectedConversationId]);

  // Сбрасываем счетчик непрочитанных сообщений для выбранной беседы
  useEffect(() => {
    if (selectedConversationId) {
      resetUnread(); // Reset global unread count when on messenger page
      const selectedConv = conversations.find(c => c.id === selectedConversationId);
      if (selectedConv && selectedConv.unread_count && selectedConv.unread_count > 0 && messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        markConversationAsRead(selectedConversationId, lastMessage.id);
      }
    }
  }, [selectedConversationId, messages, conversations, markConversationAsRead, resetUnread]);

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

  if (isLoadingConversations) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center">
        <Skeleton className="w-full max-w-lg h-[500px]" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      <ResizablePanelGroup direction={isMobile ? "vertical" : "horizontal"} className="w-full h-full max-w-full rounded-lg border bg-card">
        <ResizablePanel defaultSize={isMobile ? 30 : 25} minSize={isMobile ? 20 : 20} maxSize={isMobile ? 40 : 35}>
          <div className="flex flex-col h-full bg-background">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xl">Беседы</CardTitle>
              <Button size="sm" onClick={() => setIsNewConversationDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Новая
              </Button>
            </CardHeader>
            <CardContent className="flex-1 p-0 overflow-hidden">
              <ConversationList
                conversations={conversations}
                isLoading={isLoadingConversations}
                selectedConversationId={selectedConversationId}
                onSelectConversation={setSelectedConversationId}
              />
            </CardContent>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={isMobile ? 70 : 75}>
          <div className="flex flex-col h-full bg-background">
            <ConversationHeader conversation={selectedConversation} isLoading={isLoadingConversations} />
            <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
              {messagesError && <div className="text-red-500 p-4">{messagesError}</div>}
              <MessagesDisplay
                messages={messages}
                isLoading={isLoadingMessages}
                onDeleteForSelf={deleteMessageForSelf}
                onDeleteForAll={deleteMessageForAll}
                onMarkAsRead={handleMarkMessageAsRead}
                participants={participants} {/* Передаем участников */}
                conversationType={selectedConversation?.type || 'direct'} {/* Передаем тип беседы */}
              />
              <MessageInput onSendMessage={sendMessage} isSending={isLoadingMessages} />
            </CardContent>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      <NewConversationDialog
        isOpen={isNewConversationDialogOpen}
        onOpenChange={setIsNewConversationDialogOpen}
        onConversationCreated={handleConversationCreated}
      />
    </div>
  );
}