import React, { useRef, useEffect } from 'react';
import { Message } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/Auth';
import { Skeleton } from '@/components/ui/skeleton';

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
}

export function ChatMessages({ messages, isLoading }: ChatMessagesProps) {
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-start gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.length === 0 && (
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">Начните общение! Сообщений пока нет.</p>
        </div>
      )}
      {messages.map((message) => {
        const isMyMessage = user?.id === message.sender_id;
        const senderName = message.sender_profile?.first_name || message.sender_profile?.email || 'Неизвестный';
        const senderAvatar = message.sender_profile?.avatar_url;

        return (
          <div
            key={message.id}
            className={cn(
              "flex items-start gap-3",
              isMyMessage ? "justify-end" : "justify-start"
            )}
          >
            {!isMyMessage && (
              <Avatar className="h-8 w-8">
                {senderAvatar ? (
                  <AvatarImage src={senderAvatar} alt={senderName} />
                ) : (
                  <AvatarFallback>
                    <UserIcon className="h-4 w-4" />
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
              <span className="text-xs text-muted-foreground mb-1">
                {isMyMessage ? "Вы" : senderName} &bull; {format(new Date(message.created_at), "HH:mm", { locale: ru })}
              </span>
              <div
                className={cn(
                  "rounded-lg px-4 py-2",
                  isMyMessage
                    ? "bg-primary text-primary-foreground rounded-br-none"
                    : "bg-muted text-muted-foreground rounded-bl-none"
                )}
              >
                <p className="text-sm break-words">{message.content}</p>
              </div>
            </div>
            {isMyMessage && (
              <Avatar className="h-8 w-8">
                {senderAvatar ? (
                  <AvatarImage src={senderAvatar} alt={senderName} />
                ) : (
                  <AvatarFallback>
                    <UserIcon className="h-4 w-4" />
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