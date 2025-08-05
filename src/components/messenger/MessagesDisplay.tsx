import React, { useRef, useEffect } from 'react';
import { Message } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, MoreHorizontal, Trash2, EyeOff } from 'lucide-react';
import { format } from 'date-fns';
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
  onMarkAsRead: (messageId: string) => void; // Новое свойство
}

export function MessagesDisplay({ messages, isLoading, onDeleteForSelf, onDeleteForAll, onMarkAsRead }: MessagesDisplayProps) {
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
    if (lastMessageRef.current && messages.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            const lastMessage = messages[messages.length - 1];
            if (lastMessage && lastMessage.sender_id !== user?.id) {
              onMarkAsRead(lastMessage.id);
            }
            observer.disconnect();
          }
        },
        { threshold: 0.5 } // Когда 50% элемента видно
      );
      observer.observe(lastMessageRef.current);
      return () => observer.disconnect();
    }
  }, [messages, user, onMarkAsRead]);


  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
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

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-2">
      {messages.length === 0 && (
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground text-sm">Начните общение! Сообщений пока нет.</p>
        </div>
      )}
      {messages.map((message, index) => {
        const isMyMessage = user?.id === message.sender_id;
        const senderName = message.sender_profile?.first_name || message.sender_profile?.email || 'Неизвестный';
        const senderAvatar = message.sender_profile?.avatar_url;

        // Filter out messages deleted by the current user
        if (user && message.deleted_by_users && message.deleted_by_users.includes(user.id)) {
          return null;
        }

        return (
          <div
            key={message.id}
            className={cn(
              "flex items-start gap-2 group", // Added group for hover effects
              isMyMessage ? "justify-end" : "justify-start"
            )}
            ref={index === messages.length - 1 ? lastMessageRef : null} // Отмечаем последнее сообщение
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
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
}