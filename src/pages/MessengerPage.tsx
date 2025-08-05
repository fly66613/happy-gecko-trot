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
            <CardContent className="flex-1 p-0 overflow-hidden">
              <ConversationList
                conversations={conversations}
                isLoading={isLoadingConversations}
                selectedConversationId={selectedConversationId}
                onSelectConversation={setSelectedConversationId}
              />
              {/* <div className="p-4 text-muted-foreground">Список бесед (заглушка)</div> */}
            </CardContent>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={isMobile ? 70 : 75}>
          <div className="flex flex-col h-full bg-background">
            <ConversationHeader
              conversation={selectedConversation}
              isLoading={isLoadingConversations}
              onDeleteConversation={handleDeleteConversationClick}
            />
            {/* <div className="p-3 border-b bg-background text-muted-foreground">Заголовок беседы (заглушка)</div> */}
            <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
              {/* {messagesError && <div className="text-red-500 p-4">{messagesError}</div>}
              <MessagesDisplay
                messages={messages}
                isLoading={isLoadingMessages}
                onDeleteForSelf={deleteMessageForSelf}
                onDeleteForAll={deleteMessageForAll}
                onMarkAsRead={handleMarkMessageAsRead}
                participants={participants}
                conversationType={selectedConversation?.type || 'direct'}
              />
              <MessageInput onSendMessage={sendMessage} isSending={isLoadingMessages} /> */}
              <div className="flex-1 p-4 text-muted-foreground">Сообщения (заглушка)</div>
              <div className="p-3 border-t bg-background text-muted-foreground">Поле ввода (заглушка)</div>
            </CardContent>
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