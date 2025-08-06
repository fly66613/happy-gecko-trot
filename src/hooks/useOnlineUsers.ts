import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/Auth';
import { RealtimeChannel } from '@supabase/supabase-js';

export const useOnlineUsers = () => {
  const { user, profile } = useAuth();
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!user) {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      setOnlineUserIds(new Set());
      return;
    }

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channel = supabase.channel('online_users', {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    const handlePresenceState = (state: any) => {
      const currentOnline = new Set<string>();
      for (const userId in state) {
        if (state[userId] && state[userId].length > 0) {
          currentOnline.add(userId);
        }
      }
      setOnlineUserIds(currentOnline);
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

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        channel.untrack({ user_id: user.id });
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [user, profile]);

  return onlineUserIds;
};