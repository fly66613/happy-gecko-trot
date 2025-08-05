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
      {messages.map((message) => {
        const isMyMessage = user?.id === message.sender_id;
        const senderName = message.sender_profile?.first_name || message.sender_profile?.email || 'Неизвестный';
        const senderAvatar = message.sender_profile?.avatar_url;

        return (
          <div
            key={message.id}
            className={cn(
              "flex items-start gap-2",
              isMyMessage ? "justify-end" : "justify-start"
            )}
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
                  "rounded-lg px-3 py-1.5",
                  isMyMessage
                    ? "bg-primary text-primary-foreground rounded-br-none"
                    : "bg-muted text-muted-foreground rounded-bl-none"
                )}
              >
                <p className="text-sm break-words">{message.content}</p>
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