import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Profile } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User as UserIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { showError } from "@/utils/toast";
import { useAuth } from "@/components/Auth";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Временный интерфейс для данных из нового представления all_auth_users
interface AllAuthUser {
  id: string;
  email: string;
}

export default function UsersPage() {
  const { user: currentUser, profile: currentProfile, loading: authLoading } = useAuth();
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  const { data: profiles, isLoading: isLoadingProfiles, error: profilesError } = useQuery<Profile[]>({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, patronymic, position, phone, avatar_url");
      if (error) {
        throw new Error(error.message);
      }
      return data || [];
    },
  });

  const { data: allAuthUsers, isLoading: isLoadingAllAuthUsers, error: allAuthUsersError } = useQuery<AllAuthUser[]>({
    queryKey: ["all_auth_users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("all_auth_users")
        .select("id, email");
      if (error) {
        throw new Error(error.message);
      }
      return data || [];
    },
  });

  useEffect(() => {
    if (!currentUser || authLoading) {
      console.log("Auth loading or no current user, skipping presence subscription.");
      return;
    }

    console.log("Subscribing to presence channel for user:", currentUser.id);

    const channel = supabase.channel('online_users', {
      config: {
        presence: {
          key: currentUser.id,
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
      console.log("Updated online users:", Array.from(currentOnline));
    };

    channel
      .on('presence', { event: 'sync' }, () => {
        console.log("Presence sync event.");
        handlePresenceState(channel.presenceState());
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        console.log("Presence join event:", newPresences);
        handlePresenceState(channel.presenceState());
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        console.log("Presence leave event:", leftPresences);
        handlePresenceState(channel.presenceState());
      });

    channel.subscribe(async (status) => {
      console.log("Channel subscription status:", status);
      if (status === 'SUBSCRIBED') {
        await channel.track({
          user_id: currentUser.id,
          email: currentUser.email,
          first_name: currentProfile?.first_name,
          last_name: currentProfile?.last_name,
          avatar_url: currentProfile?.avatar_url,
        });
        console.log("Tracked current user presence:", currentUser.id);
      }
    });

    return () => {
      console.log("Unsubscribing from presence channel for user:", currentUser.id);
      if (currentUser) {
        channel.untrack({ user_id: currentUser.id });
      }
      channel.unsubscribe();
    };
  }, [currentUser, currentProfile, authLoading]);

  const isLoading = isLoadingProfiles || isLoadingAllAuthUsers;
  const error = profilesError || allAuthUsersError;

  const users = isLoading || error ? [] : profiles?.map(profile => {
    const authUser = allAuthUsers?.find(au => au.id === profile.id);
    return {
      ...profile,
      email: authUser?.email || null,
    };
  }).sort((a, b) => {
    const nameA = a.first_name || a.email || '';
    const nameB = b.first_name || b.email || '';
    return nameA.localeCompare(nameB);
  });

  if (isLoading) {
    return (
      <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
        <h1 className="text-3xl font-bold mb-6">Пользователи системы</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-3 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    showError(`Не удалось загрузить список пользователей: ${error.message}`);
    return (
      <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
        <h1 className="text-3xl font-bold mb-6">Ошибка</h1>
        <p className="text-red-500">Не удалось загрузить список пользователей: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <h1 className="text-3xl font-bold mb-6">Пользователи системы</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {users && users.length > 0 ? (
          users.map((userProfile) => {
            const isOnline = onlineUserIds.has(userProfile.id);
            return (
              <Card key={userProfile.id}>
                <CardHeader className="flex flex-row items-center gap-4 pb-2">
                  <div className="relative">
                    <Avatar className="h-12 w-12">
                      {userProfile.avatar_url ? (
                        <AvatarImage src={userProfile.avatar_url} alt={`${userProfile.first_name} ${userProfile.last_name}`} />
                      ) : (
                        <AvatarFallback>
                          <UserIcon className="h-6 w-6" />
                        </AvatarFallback>
                      )}
                    </Avatar>
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 ring-2 ring-background" />
                    )}
                  </div>
                  <div className="flex flex-col">
                    <CardTitle className="text-lg">
                      {userProfile.first_name || userProfile.last_name
                        ? `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim()
                        : userProfile.email || `Пользователь (${userProfile.id.substring(0, 8)}...)`}
                    </CardTitle>
                    {userProfile.email && (userProfile.first_name || userProfile.last_name) && (
                      <p className="text-sm text-muted-foreground">{userProfile.email}</p>
                    )}
                    {userProfile.position && (
                      <p className="text-sm text-muted-foreground">{userProfile.position}</p>
                    )}
                  </div>
                </CardHeader>
              </Card>
            );
          })
        ) : (
          <p className="text-muted-foreground">В системе пока нет других пользователей.</p>
        )}
      </div>
    </div>
  );
}