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
    // Если бесед нет, или выбранная беседа больше не существует, сбрасываем выбор
    if (!isLoadingConversations && selectedConversationId && !conversations.some(c => c.id === selectedConversationId)) {
      setSelectedConversationId(null);
    }
    // Если бесед нет вообще, убеждаемся, что ничего не выбрано
    if (!isLoadingConversations && conversations.length === 0 && selectedConversationId) {
      setSelectedConversationId(null);
    }
    // Удалена логика автоматического выбора первой беседы при загрузке
  }, [conversations, isLoadingConversations, selectedConversationId]);

  useEffect(() => {
    if (selectedConversationId && messages.length > 0) {
      const selectedConv = conversations.find(c => c.id === selectedConversationId);
      const lastMessage = messages[messages.length - 1];
      // Проверяем, что последнее сообщение не от текущего пользователя и что оно еще не прочитано
      const currentUserParticipant = selectedConv?.participants?.find(p => p.user_id === selectedConv.user_id);
      if (selectedConv && lastMessage.sender_id !== currentUserParticipant?.user_id && lastMessage.id !== currentUserParticipant?.last_read_message_id) {
        console.log(`MessengerPage: Marking conversation ${selectedConversationId} as read up to message ${lastMessage.id}`);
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

  const confirmDeleteConversation = async () => {
    if (conversationToDeleteId) {
      await deleteConversation(conversationToDeleteId);
      setSelectedConversationId(null); // Сбрасываем выбранную беседу после удаления
      setConversationToDeleteId(null);
      setIsDeleteDialogOpen(false);
    }
  };

  if (isLoadingConversations) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background">
        <Skeleton className="w-full max-w-lg h-[500px]" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-background">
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
            <CardContent className="flex-1 p-0">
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
          <div className="flex flex-col bg-background h-full">
            <ConversationHeader
              conversation={selectedConversation}
              isLoading={isLoadingConversations}
              onDeleteConversation={handleDeleteConversationClick}
            />
            {messagesError && <div className="text-red-500 p-4">{messagesError}</div>}
            {selectedConversationId ? (
              <div className="flex-1 flex flex-col min-h-0"> {/* Новый контейнер для сообщений и ввода */}
                <MessagesDisplay
                  messages={messages}
                  isLoading={isLoadingMessages}
                  onDeleteForSelf={deleteMessageForSelf}
                  onDeleteForAll={deleteMessageForAll}
                  onMarkAsRead={handleMarkMessageAsRead}
                  participants={participants}
                  conversationType={selectedConversation?.type || 'direct'}
                  className="flex-1 overflow-y-auto" // Переносим сюда
                />
                <MessageInput onSendMessage={sendMessage} isSending={isLoadingMessages} />
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-center p-4">
                Выберите беседу или создайте новую, чтобы начать общение.
              </div>
            )}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      <NewConversationDialog
        isOpen={isNewConversationDialogOpen}
        onOpenChange={setIsNewConversationDialogOpen}
        onConversationCreated={handleConversationCreated}
      />

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Подтвердите удаление беседы</AlertDialogTitle>
            <AlertDialogDescription>
              Вы уверены, что хотите удалить эту беседу? Это действие необратимо и удалит все сообщения для всех участников.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="ghost">Отмена</Button>
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteConversation}>
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}