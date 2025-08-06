import React, { useRef, useEffect, useCallback } from 'react';
import { Message, ConversationParticipant } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, MoreHorizontal, Trash2, EyeOff, CheckCheck } from 'lucide-react';
import { format, parseISO, isSameDay, isToday, isYesterday } from 'date-fns';
import { ru } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/Auth';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button';

interface MessagesDisplayProps {
  messages: Message[];
  isLoading: boolean;
  onDeleteForSelf: (messageId: string) => void;
  onDeleteForAll: (messageId: string) => void;
  onMarkAsRead: (messageId: string) => void;
  participants: ConversationParticipant[]; // Новое свойство
  conversationType: 'direct' | 'group'; // Новое свойство
  className?: string; // Добавлено свойство className
}

export function MessagesDisplay({ messages, isLoading, onDeleteForSelf, onDeleteForAll, onMarkAsRead, participants, conversationType, className }: MessagesDisplayProps) {
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Отмечаем последнее сообщение как прочитанное, когда оно становится видимым
  useEffect(() => {
    if (lastMessageRef.current && messages.length > 0 && user) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            const lastMessage = messages[messages.length - 1];
            console.log(`MessagesDisplay: IntersectionObserver triggered. isIntersecting: ${entries[0].isIntersecting}`);
            if (lastMessage && lastMessage.sender_id !== user.id) {
              console.log(`MessagesDisplay: Last message from other user (${lastMessage.sender_id}) is visible. Current user: ${user.id}. Marking as read: ${lastMessage.id}`);
              onMarkAsRead(lastMessage.id);
            } else {
              console.log(`MessagesDisplay: Last message is from current user or no last message. Not marking as read.`);
            }
            observer.disconnect();
          } else {
            console.log(`MessagesDisplay: IntersectionObserver triggered. isIntersecting: ${entries[0].isIntersecting}`);
          }
        },
        { threshold: 0.5 } // Когда 50% элемента видно
      );
      observer.observe(lastMessageRef.current);
      return () => observer.disconnect();
    }
  }, [messages, user, onMarkAsRead]);

  // Определяем, прочитано ли последнее сообщение, отправленное текущим пользователем, другим участником
  const getReadStatusForMyMessage = useCallback((messageId: string) => {
    if (conversationType !== 'direct' || !user) return false;

    const otherParticipant = participants.find(p => p.user_id !== user.id);
    if (!otherParticipant || !otherParticipant.last_read_message_id) return false;

    // Находим индекс текущего сообщения и индекс последнего прочитанного сообщения другим участником
    const currentMessageIndex = messages.findIndex(msg => msg.id === messageId);
    const lastReadIndexByOther = messages.findIndex(msg => msg.id === otherParticipant.last_read_message_id);

    const isRead = currentMessageIndex !== -1 && lastReadIndexByOther !== -1 && currentMessageIndex <= lastReadIndexByOther;
    // console.log(`MessagesDisplay: Message ${messageId} (my message) read status: ${isRead}. Other participant last read: ${otherParticipant.last_read_message_id}`);
    return isRead;

  }, [messages, user, participants, conversationType]);


  if (isLoading) {
    return (
      <div className={cn("p-3 space-y-2", className)}> {/* Применяем className здесь */}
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
    <div className={cn("relative", className)}> {/* Родительский div теперь flex-1 и relative */}
      <div className="absolute inset-0 p-3 space-y-2 overflow-y-auto"> {/* Внутренний div для прокрутки */}
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground text-sm">Начните общение! Сообщений пока нет.</p>
          </div>
        )}
        {messages.map((message, index) => {
          const isMyMessage = user?.id === message.sender_id;
          const senderName = message.sender_profile?.first_name || message.sender_profile?.email?.split('@')[0] || 'Неизвестный';
          const senderAvatar = message.sender_profile?.avatar_url;

          // Логика разделителя по дате
          const messageDate = parseISO(message.created_at);
          const showDateSeparator = lastDate === null || !isSameDay(messageDate, parseISO(lastDate));
          lastDate = message.created_at; // Обновляем lastDate для следующей итерации

          // Фильтруем сообщения, удаленные текущим пользователем
          if (user && message.deleted_by_users && message.deleted_by_users.includes(user.id)) {
            return null;
          }

          const isLastMessageInConversation = index === messages.length - 1;
          const isRead = isMyMessage && getReadStatusForMyMessage(message.id);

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
                  "flex items-start gap-2 group", // Added group for hover effects
                  isMyMessage ? "justify-end" : "justify-start"
                )}
                ref={isLastMessageInConversation ? lastMessageRef : null} // Отмечаем последнее сообщение
              >
                {!isMyMessage && (
                  <Avatar className="h-7 w-7">
                    {senderAvatar ? (
                      <AvatarImage src={senderAvatar} alt={senderName} />
                    ) : (
                      <AvatarFallback>
                        <UserIcon className="h-3.5 w-3.5" />
                      </AvatarFallback>
                    )}
                  </Avatar>
                )}
                <div
                  className={cn(
                    "flex flex-col max-w-[70%]",
                    isMyMessage ? "items-end" : "items-start"
                  )}
                >
                  <span className="text-xs text-muted-foreground mb-0.5">
                    {isMyMessage ? "Вы" : senderName} &bull; {format(new Date(message.created_at), "HH:mm", { locale: ru })}
                  </span>
                  <div
                    className={cn(
                      "rounded-lg px-3 py-1.5 relative", // Added relative for dropdown positioning
                      isMyMessage
                        ? "bg-primary text-primary-foreground rounded-br-none"
                        : "bg-muted text-muted-foreground rounded-bl-none"
                    )}
                  >
                    <p className="text-sm break-words">{message.content}</p>
                    {isMyMessage && isRead && conversationType === 'direct' && (
                      <div className="absolute bottom-0.5 right-1.5 text-primary-foreground/80">
                        <CheckCheck className="h-3 w-3" />
                      </div>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "absolute top-0.5 opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6",
                            isMyMessage ? "-left-7" : "-right-7"
                          )}
                        >
                          <MoreHorizontal className="h-3 w-3" />
                          <span className="sr-only">Действия с сообщением</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={isMyMessage ? "end" : "start"} side="top">
                        <DropdownMenuItem onClick={() => onDeleteForSelf(message.id)}>
                          <EyeOff className="mr-2 h-4 w-4" />
                          Удалить для меня
                        </DropdownMenuItem>
                        {isMyMessage && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => onDeleteForAll(message.id)} className="text-red-600 focus:text-red-600">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Удалить для всех
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                {isMyMessage && (
                  <Avatar className="h-7 w-7">
                    {senderAvatar ? (
                      <AvatarImage src={senderAvatar} alt={senderName} />
                    ) : (
                      <AvatarFallback>
                        <UserIcon className="h-3.5 w-3.5" />
                      </AvatarFallback>
                    )}
                  </Avatar>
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