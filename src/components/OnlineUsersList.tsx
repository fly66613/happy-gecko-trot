import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface OnlineUser {
  user_id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  avatar_url?: string | null;
}

export function OnlineUsersList() {
  const { user, profile, loading: authLoading } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user || authLoading) {
      setIsLoading(true);
      return;
    }

    setIsLoading(false);

    const channel = supabase.channel('online_users', {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    const handlePresenceState = (state: any) => {
      const currentOnlineUsers: OnlineUser[] = [];
      for (const userId in state) {
        if (state[userId] && state[userId].length > 0) {
          const userData = state[userId][0];
          currentOnlineUsers.push({
            user_id: userId,
            email: userData.email,
            first_name: userData.first_name,
            last_name: userData.last_name,
            avatar_url: userData.avatar_url,
          });
        }
      }
      currentOnlineUsers.sort((a, b) => {
        const nameA = a.first_name || a.email || '';
        const nameB = b.first_name || b.email || '';
        return nameA.localeCompare(nameB);
      });
      setOnlineUsers(currentOnlineUsers);
    };

    channel
      .on('presence', { event: 'sync' }, () => {
        handlePresenceState(channel.presenceState());
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        handlePresenceState(channel.presenceState());
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        handlePresenceState(channel.presenceState());
      });

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          user_id: user.id,
          email: user.email,
          first_name: profile?.first_name,
          last_name: profile?.last_name,
          avatar_url: profile?.avatar_url,
        });
      }
    });

    return () => {
      if (user) {
        channel.untrack({ user_id: user.id });
      }
      channel.unsubscribe();
    };
  }, [user, profile, authLoading]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Пользователи онлайн</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Пользователи онлайн ({onlineUsers.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {onlineUsers.length > 0 ? (
          <ul className="space-y-2">
            {onlineUsers.map((onlineUser) => (
              <li key={onlineUser.user_id} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                <Avatar className="h-9 w-9">
                  {onlineUser.avatar_url ? (
                    <AvatarImage src={onlineUser.avatar_url} alt={`${onlineUser.first_name || onlineUser.email}`} />
                  ) : (
                    <AvatarFallback>
                      <UserIcon className="h-4 w-4" />
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="flex flex-col">
                  <span className="font-medium text-sm">
                    {onlineUser.first_name || onlineUser.last_name
                      ? `${onlineUser.first_name || ''} ${onlineUser.last_name || ''}`.trim()
                      : onlineUser.email}
                  </span>
                  {(onlineUser.first_name || onlineUser.last_name) && onlineUser.email && (
                    <span className="text-xs text-muted-foreground">{onlineUser.email}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            Пока нет пользователей онлайн.
          </p>
        )}
      </CardContent>
    </Card>
  );
}