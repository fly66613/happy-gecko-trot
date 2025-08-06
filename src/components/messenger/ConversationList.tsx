import React from 'react';
import { Conversation } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNowStrict, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useAuth } from '@/components/Auth';
import { useUnreadMessages } from '@/components/UnreadMessagesProvider';

interface ConversationListProps {
  conversations: Conversation[];
  isLoading: boolean;
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
}

export function ConversationList({
  conversations,
  isLoading,
  selectedConversationId,
  onSelectConversation,
}: ConversationListProps) {
  const { user: currentUser } = useAuth();
  const { onlineUserIds } = useUnreadMessages();

  if (isLoading) {
    return (
      <div className="space-y-2 p-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-2 rounded-md">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-2 space-y-1">
      {conversations.length === 0 && (
        <div className="text-center text-muted-foreground p-4">
          У вас пока нет бесед. Начните новую!
        </div>
      )}
      {conversations.map((conv) => {
        const isDirectChat = conv.type === 'direct';
        const otherParticipant = isDirectChat
          ? conv.participants?.find(p => p.user_id !== currentUser?.id)
          : null;
        const isOnline = isDirectChat && otherParticipant ? onlineUserIds.has(otherParticipant.user_id) : false;

        return (
          <div
            key={conv.id}
            className={cn(
              "flex items-center gap-3 p-2 rounded-md cursor-pointer hover:bg-muted/50 transition-colors",
              selectedConversationId === conv.id && "bg-muted"
            )}
            onClick={() => onSelectConversation(conv.id)}
          >
            <div className="relative">
              <Avatar className="h-10 w-10">
                {conv.display_avatar_url ? (
                  <AvatarImage src={conv.display_avatar_url} alt={conv.display_name || "Беседа"} />
                ) : (
                  <AvatarFallback>
                    {conv.type === 'group' ? <Users className="h-5 w-5" /> : <UserIcon className="h-5 w-5" />}
                  </AvatarFallback>
                )}
              </Avatar>
              {isOnline && (
                <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 ring-2 ring-background" />
              )}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="font-medium truncate">{conv.display_name}</span>
                {conv.unread_count && conv.unread_count > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-primary-foreground bg-primary rounded-full">
                    {conv.unread_count}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground truncate">
                {isDirectChat && isOnline
                  ? "Онлайн"
                  : formatDistanceToNowStrict(parseISO(conv.last_message_at), { addSuffix: true, locale: ru })}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}