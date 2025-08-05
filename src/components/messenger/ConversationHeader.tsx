import React from 'react';
import { Conversation } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, Users, Info } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface ConversationHeaderProps {
  conversation: Conversation | null;
  isLoading: boolean;
}

export function ConversationHeader({ conversation, isLoading }: ConversationHeaderProps) {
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

  const participantNames = conversation.participants
    ?.map(p => p.profiles?.first_name || p.profiles?.email?.split('@')[0])
    .filter(Boolean)
    .join(', ');

  return (
    <div className="flex items-center gap-3 p-3 border-b bg-background">
      <Avatar className="h-10 w-10">
        {conversation.display_avatar_url ? (
          <AvatarImage src={conversation.display_avatar_url} alt={conversation.display_name || "Беседа"} />
        ) : (
          <AvatarFallback>
            {conversation.type === 'group' ? <Users className="h-5 w-5" /> : <UserIcon className="h-5 w-5" />}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="flex-1">
        <h2 className="text-lg font-semibold">{conversation.display_name}</h2>
        {conversation.type === 'group' && participantNames && (
          <p className="text-sm text-muted-foreground truncate">{participantNames}</p>
        )}
      </div>
      {conversation.type === 'group' && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon">
              <Info className="h-5 w-5 text-muted-foreground" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Участники: {participantNames}</p>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}