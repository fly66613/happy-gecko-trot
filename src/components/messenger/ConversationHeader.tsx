import React from 'react';
import { Conversation } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, Users, MoreHorizontal, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from '@/components/Auth'; // Импорт useAuth
import { useUnreadMessages } from '@/components/UnreadMessagesProvider'; // Импорт useUnreadMessages
import { cn } from '@/lib/utils'; // Импорт cn

interface ConversationHeaderProps {
  conversation: Conversation | null;
  isLoading: boolean;
  onDeleteConversation: (conversationId: string) => void;
}

export function ConversationHeader({ conversation, isLoading, onDeleteConversation }: ConversationHeaderProps) {
  const { user: currentUser } = useAuth();
  const { onlineUserIds } = useUnreadMessages();

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 p-3 border-b bg-background">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-1">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="flex items-center gap-3 p-3 border-b bg-background">
        <h2 className="text-lg font-semibold text-muted-foreground">Выберите беседу</h2>
      </div>
    );
  }

  const isDirectChat = conversation.type === 'direct';
  const otherParticipant = isDirectChat
    ? conversation.participants?.find(p => p.user_id !== currentUser?.id)
    : null;
  const isOnline = isDirectChat && otherParticipant ? onlineUserIds.has(otherParticipant.user_id) : false;

  return (
    <div className="flex items-center gap-3 p-3 border-b bg-background">
      <div className="relative">
        <Avatar className="h-10 w-10">
          {conversation.display_avatar_url ? (
            <AvatarImage src={conversation.display_avatar_url} alt={conversation.display_name || "Беседа"} />
          ) : (
            <AvatarFallback>
              {conversation.type === 'group' ? <Users className="h-5 w-5" /> : <UserIcon className="h-5 w-5" />}
            </AvatarFallback>
          )}
        </Avatar>
        {isOnline && (
          <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 ring-2 ring-background" />
        )}
      </div>
      <div className="flex-1">
        <h2 className="text-lg font-semibold">{conversation.display_name}</h2>
        {isDirectChat && isOnline && (
          <p className="text-sm text-green-500">Онлайн</p>
        )}
        {/* Отображение participantNames пока остается закомментированным */}
        {/* {conversation.type === 'group' && participantNames && (
          <p className="text-sm text-muted-foreground truncate">{participantNames}</p>
        )} */}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreHorizontal className="h-5 w-5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {/* Временно оставляем только один пункт меню для удаления */}
          <DropdownMenuItem onClick={() => onDeleteConversation(conversation.id)} className="text-red-600 focus:text-red-600">
            <Trash2 className="mr-2 h-4 w-4" />
            Удалить беседу
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}