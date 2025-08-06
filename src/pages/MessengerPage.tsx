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
import { PlusCircle, X, Trash2, EyeOff } from 'lucide-react';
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
import { useAuth } from '@/components/Auth';
import { Message } from '@/types'; // Импорт типа Message

export default function MessengerPage() {
  const { conversations, isLoading: isLoadingConversations, markConversationAsRead, deleteConversation } = useConversations(true);
  const isMobile = useIsMobile();
  const { user } = useAuth();

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [isNewConversationDialogOpen, setIsNewConversationDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<'conversation' | 'messages' | null>(null);
  const [conversationToDeleteId, setConversationToDeleteId] = useState<string | null>(null);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null); // Новое состояние для редактирования

  const {
    messages,
    isLoading: isLoadingMessages,
    error: messagesError,
    sendMessage,
    updateMessage, // Получаем новую функцию
    deleteMessageForSelf,
    deleteMessageForAll,
    participants,
  } = useMessages(selectedConversationId);

  useEffect(() => {
    if (!isLoadingConversations && selectedConversationId && !conversations.some(c => c.id === selectedConversationId)) {
      setSelectedConversationId(null);
    }
    if (!isLoadingConversations && conversations.length === 0 && selectedConversationId) {
      setSelectedConversationId(null);
    }
  }, [conversations, isLoadingConversations, selectedConversationId]);

  useEffect(() => {
    if (selectedConversationId && messages.length > 0) {
      const selectedConv = conversations.find(c => c.id === selectedConversationId);
      const lastMessage = messages[messages.length - 1];
      const currentUserParticipant = selectedConv?.participants?.find(p => p.user_id === user?.id);
      if (selectedConv && lastMessage.sender_id !== currentUserParticipant?.user_id && lastMessage.id !== currentUserParticipant?.last_read_message_id) {
        markConversationAsRead(selectedConversationId, lastMessage.id);
      }
    }
  }, [selectedConversationId, messages, conversations, markConversationAsRead, user]);

  const selectedConversation = useMemo(() => {
    return conversations.find(conv => conv.id === selectedConversationId) || null;
  }, [conversations, selectedConversationId]);

  const canDeleteForAll = useMemo(() => {
    if (!user || selectedMessageIds.length === 0) return false;
    return selectedMessageIds.every(id => messages.find(msg => msg.id === id)?.sender_id === user.id);
  }, [selectedMessageIds, messages, user]);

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
    setDialogType('conversation');
    setIsDeleteDialogOpen(true);
  };

  const handleStartSelection = (messageId: string) => {
    setSelectionMode(true);
    setSelectedMessageIds([messageId]);
    setEditingMessage(null); // Отменяем редактирование при начале выделения
  };

  const handleSelectMessage = (messageId: string) => {
    setSelectedMessageIds(prev => {
      if (prev.includes(messageId)) {
        const newSelection = prev.filter(id => id !== messageId);
        if (newSelection.length === 0) {
          setSelectionMode(false);
        }
        return newSelection;
      } else {
        return [...prev, messageId];
      }
    });
  };

  const handleCancelSelection = () => {
    setSelectionMode(false);
    setSelectedMessageIds([]);
  };

  const handleDeleteSelectedForSelf = async () => {
    if (selectedMessageIds.length > 0) {
      await deleteMessageForSelf(selectedMessageIds);
      handleCancelSelection();
    }
  };

  const handleDeleteSelectedForAll = async () => {
    if (selectedMessageIds.length > 0 && canDeleteForAll) {
      setDialogType('messages');
      setIsDeleteDialogOpen(true);
    }
  };

  const handleEditMessage = (message: Message) => {
    setEditingMessage(message);
    handleCancelSelection(); // Отменяем режим выделения при начале редактирования
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
  };

  const confirmDeletion = async () => {
    if (dialogType === 'conversation' && conversationToDeleteId) {
      await deleteConversation(conversationToDeleteId);
      setSelectedConversationId(null);
      setConversationToDeleteId(null);
    } else if (dialogType === 'messages' && selectedMessageIds.length > 0) {
      await deleteMessageForAll(selectedMessageIds);
      handleCancelSelection();
    }
    setIsDeleteDialogOpen(false);
    setDialogType(null);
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
            {selectionMode && selectedMessageIds.length > 0 ? (
              <div className="flex items-center justify-between p-3 border-b bg-muted">
                <span className="font-semibold text-sm">{selectedMessageIds.length} выбрано</span>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={handleDeleteSelectedForSelf}>
                    <EyeOff className="mr-2 h-4 w-4" />
                    Удалить для меня
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleDeleteSelectedForAll} disabled={!canDeleteForAll}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Удалить для всех
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleCancelSelection}>
                    <X className="h-4 w-4" />
                    <span className="sr-only">Отмена</span>
                  </Button>
                </div>
              </div>
            ) : (
              <ConversationHeader
                conversation={selectedConversation}
                isLoading={isLoadingConversations}
                onDeleteConversation={handleDeleteConversationClick}
              />
            )}
            {messagesError && <div className="text-red-500 p-4">{messagesError}</div>}
            {selectedConversationId ? (
              <div className="flex-1 flex flex-col min-h-0">
                <MessagesDisplay
                  messages={messages}
                  isLoading={isLoadingMessages}
                  onDeleteForSelf={deleteMessageForSelf}
                  onDeleteForAll={deleteMessageForAll}
                  onMarkAsRead={handleMarkMessageAsRead}
                  participants={participants}
                  conversationType={selectedConversation?.type || 'direct'}
                  className="flex-1 overflow-y-auto"
                  selectedMessageIds={selectedMessageIds}
                  selectionMode={selectionMode}
                  onSelectMessage={handleSelectMessage}
                  onStartSelection={handleStartSelection}
                  onEditMessage={handleEditMessage} // Передаем функцию редактирования
                />
                <MessageInput
                  onSendMessage={sendMessage}
                  onUpdateMessage={updateMessage} // Передаем функцию обновления
                  isSending={isLoadingMessages}
                  editingMessage={editingMessage} // Передаем редактируемое сообщение
                  onCancelEdit={handleCancelEdit} // Передаем функцию отмены редактирования
                />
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
            <AlertDialogTitle>
              {dialogType === 'conversation' ? "Подтвердите удаление беседы" : "Подтвердите удаление сообщений"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialogType === 'conversation'
                ? "Вы уверены, что хотите удалить эту беседу? Это действие необратимо и удалит все сообщения для всех участников."
                : `Вы уверены, что хотите удалить ${selectedMessageIds.length} выбранных сообщений для всех? Это действие необратимо.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="ghost" onClick={() => setIsDeleteDialogOpen(false)}>Отмена</Button>
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeletion}>
              {dialogType === 'conversation' ? "Удалить беседу" : "Удалить"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}