import React, { useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import { Message, ConversationParticipant } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, Pencil, Trash2, EyeOff, CheckCheck, Paperclip } from 'lucide-react';
import { format, parseISO, isSameDay, isToday, isYesterday } from 'date-fns';
import { ru } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/Auth';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { downloadFile } from '@/utils/file';
import { useUnreadMessages } from '@/components/UnreadMessagesProvider'; // Импорт useUnreadMessages

interface MessagesDisplayProps {
  messages: Message[];
  isLoading: boolean;
  onDeleteForSelf: (messageIds: string[]) => void;
  onDeleteForAll: (messageIds: string[]) => void;
  onMarkAsRead: (messageId: string) => void;
  participants: ConversationParticipant[];
  conversationType: 'direct' | 'group';
  className?: string;
  selectedMessageIds: string[];
  selectionMode: boolean;
  onSelectMessage: (messageId: string) => void;
  onStartSelection: (messageId: Message) => void; // Изменено на Message
  onEditMessage: (message: Message) => void;
  conversationId: string | null;
}

// Вспомогательная функция для определения, является ли файл изображением
const isImageFile = (fileName: string) => {
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
  const lowerCaseFileName = fileName.toLowerCase();
  return imageExtensions.some(ext => lowerCaseFileName.endsWith(ext));
};

export function MessagesDisplay({
  messages,
  isLoading,
  onDeleteForSelf,
  onDeleteForAll,
  onMarkAsRead,
  participants,
  conversationType,
  className,
  selectedMessageIds,
  selectionMode,
  onSelectMessage,
  onStartSelection,
  onEditMessage,
  conversationId,
}: MessagesDisplayProps) {
  const { user } = useAuth();
  const { onlineUserIds } = useUnreadMessages(); // Используем onlineUserIds
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Прокрутка к концу при изменении сообщений (новые сообщения)
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Прокрутка к концу при смене беседы (первоначальная загрузка)
  useLayoutEffect(() => {
    if (!isLoading) {
      scrollToBottom();
    }
  }, [conversationId, isLoading]);

  useEffect(() => {
    if (lastMessageRef.current && messages.length > 0 && user) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            const lastMessage = messages[messages.length - 1];
            if (lastMessage && lastMessage.sender_id !== user.id) {
              onMarkAsRead(lastMessage.id);
            }
            observer.disconnect();
          }
        },
        { threshold: 0.5 }
      );
      observer.observe(lastMessageRef.current);
      return () => observer.disconnect();
    }
  }, [messages, user, onMarkAsRead]);

  const getReadStatusForMyMessage = useCallback((messageId: string) => {
    if (conversationType !== 'direct' || !user) return false;

    const otherParticipant = participants.find(p => p.user_id !== user.id);
    if (!otherParticipant || !otherParticipant.last_read_message_id) return false;

    const currentMessageIndex = messages.findIndex(msg => msg.id === messageId);
    const lastReadIndexByOther = messages.findIndex(msg => msg.id === otherParticipant.last_read_message_id);

    const isRead = currentMessageIndex !== -1 && lastReadIndexByOther !== -1 && currentMessageIndex <= lastReadIndexByOther;
    return isRead;
  }, [messages, user, participants, conversationType]);

  const handleDownload = (e: React.MouseEvent, fileUrl: string, fileName: string) => {
    e.preventDefault();
    downloadFile(fileUrl, fileName);
  };

  if (isLoading) {
    return (
      <div className={cn("p-3 space-y-2", className)}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-start gap-2">
            <Skeleton className="h-7 w-7 rounded-full" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  let lastDate: string | null = null;

  return (
    <div className={cn("relative", className)}>
      <div className="absolute inset-0 p-3 space-y-2 overflow-y-auto">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground text-sm">Начните общение! Сообщений пока нет.</p>
          </div>
        )}
        {messages.map((message, index) => {
          const isMyMessage = user?.id === message.sender_id;
          const senderName = message.sender_profile?.first_name || message.sender_profile?.email?.split('@')[0] || 'Неизвестный';
          const senderAvatar = message.sender_profile?.avatar_url;
          const isSelected = selectedMessageIds.includes(message.id);
          const isSenderOnline = onlineUserIds.has(message.sender_id); // Проверяем онлайн-статус отправителя

          const messageDate = parseISO(message.created_at);
          const showDateSeparator = lastDate === null || !isSameDay(messageDate, parseISO(lastDate));
          lastDate = message.created_at;

          if (user && message.deleted_by_users && message.deleted_by_users.includes(user.id)) {
            return null;
          }

          const isLastMessageInConversation = index === messages.length - 1;
          const isRead = isMyMessage && conversationType === 'direct' && getReadStatusForMyMessage(message.id);

          const formattedDate = isToday(messageDate)
            ? 'Сегодня'
            : isYesterday(messageDate)
            ? 'Вчера'
            : format(messageDate, "d MMMM yyyy", { locale: ru });

          return (
            <React.Fragment key={message.id}>
              {showDateSeparator && (
                <div className="flex justify-center my-4">
                  <span className="bg-muted px-3 py-1 rounded-full text-xs text-muted-foreground">
                    {formattedDate}
                  </span>
                </div>
              )}
              <div
                className={cn(
                  "flex items-end gap-2 group relative py-1",
                  isMyMessage ? "justify-end" : "justify-start",
                  selectionMode && "cursor-pointer"
                )}
                ref={isLastMessageInConversation ? lastMessageRef : null}
                onClick={() => {
                  if (selectionMode) {
                    onSelectMessage(message.id);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onStartSelection(message); // Передаем весь объект сообщения
                }}
              >
                {/* Checkbox для режима выбора */}
                {selectionMode && (
                  <div className="flex items-end justify-center h-7 w-7 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Checkbox id={`msg-select-${message.id}`} checked={isSelected} onCheckedChange={() => onSelectMessage(message.id)} />
                  </div>
                )}

                {/* Аватар для сообщений других пользователей */}
                {!isMyMessage && (
                  <div className="relative">
                    <Avatar className="h-7 w-7 flex-shrink-0">
                      {senderAvatar ? (
                        <AvatarImage src={senderAvatar} alt={senderName} />
                      ) : (
                        <AvatarFallback>
                          <UserIcon className="h-3.5 w-3.5" />
                        </AvatarFallback>
                      )}
                    </Avatar>
                    {isSenderOnline && (
                      <span className="absolute bottom-0 right-0 block h-2 w-2 rounded-full bg-green-500 ring-1 ring-background" />
                    )}
                  </div>
                )}

                {/* Основной блок содержимого сообщения (информация об отправителе + контент) */}
                <div
                  className={cn(
                    "flex flex-col max-w-[70%]",
                    isMyMessage ? "items-end" : "items-start"
                  )}
                >
                  <span className="text-xs text-muted-foreground mb-0.5">
                    {isMyMessage ? "Вы" : senderName} &bull; {format(new Date(message.created_at), "HH:mm", { locale: ru })}
                  </span>

                  {message.content && (
                    <div
                      className={cn(
                        "rounded-lg px-3 py-1.5 relative",
                        isMyMessage ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted text-muted-foreground rounded-bl-none",
                      )}
                    >
                      <p className="text-sm break-words">{message.content}</p>
                    </div>
                  )}

                  {message.file_url && message.file_name && (
                    isImageFile(message.file_name) ? (
                      <div
                        className={cn(
                          "max-w-[250px] rounded-lg overflow-hidden relative mt-1",
                          isMyMessage ? "bg-primary" : "bg-muted", // Фон для изображений
                          isMyMessage ? "rounded-br-none" : "rounded-bl-none" // Углы для изображений
                        )}
                      >
                        <img
                          src={message.file_url}
                          alt={message.file_name}
                          className="w-full h-auto object-cover cursor-pointer"
                          onClick={(e) => handleDownload(e, message.file_url!, message.file_name!)}
                        />
                      </div>
                    ) : (
                      <a
                        href={message.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "flex items-center gap-1 text-xs mt-1 p-1 rounded-md",
                          isMyMessage ? "bg-primary-foreground/20 hover:bg-primary-foreground/30" : "bg-background/50 hover:bg-background/70"
                        )}
                        onClick={(e) => handleDownload(e, message.file_url!, message.file_name!)}
                      >
                        <Paperclip className="h-3 w-3" />
                        <span className="truncate">{message.file_name}</span>
                      </a>
                    )
                  )}
                </div>

                {/* Индикатор прочтения и кнопка редактирования (перемещены за пределы пузырей) */}
                {isMyMessage && (
                  <div className="flex flex-col items-end justify-end h-full pb-1">
                    {isRead && (
                      <div className="text-muted-foreground/80 mb-1">
                        <CheckCheck className="h-3 w-3" />
                      </div>
                    )}
                    {!selectionMode && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditMessage(message);
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                        <span className="sr-only">Редактировать сообщение</span>
                      </Button>
                    )}
                  </div>
                )}

                {/* Аватар для моих сообщений */}
                {isMyMessage && (
                  <div className="relative">
                    <Avatar className="h-7 w-7 flex-shrink-0">
                      {senderAvatar ? (
                        <AvatarImage src={senderAvatar} alt={senderName} />
                      ) : (
                        <AvatarFallback>
                          <UserIcon className="h-3.5 w-3.5" />
                        </AvatarFallback>
                      )}
                    </Avatar>
                    {isSenderOnline && (
                      <span className="absolute bottom-0 right-0 block h-2 w-2 rounded-full bg-green-500 ring-1 ring-background" />
                    )}
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}