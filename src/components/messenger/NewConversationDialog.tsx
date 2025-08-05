import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input'; // Оставляем Input, если он нужен для других целей, но для поиска используем CommandInput
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Profile, AllAuthUser } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, Check } from 'lucide-react';
import { useAuth } from '@/components/Auth';
import { useConversations } from '@/hooks/useConversations';
import { showError } from '@/utils/toast';
import { cn } from '@/lib/utils';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";

interface NewConversationDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onConversationCreated: (conversationId: string) => void;
}

export function NewConversationDialog({ isOpen, onOpenChange, onConversationCreated }: NewConversationDialogProps) {
  const { user: currentUser } = useAuth();
  const { createDirectConversation, createGroupConversation } = useConversations();

  const [tab, setTab] = useState('direct');
  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isSearchInputFocused, setIsSearchInputFocused] = useState(false); // Новое состояние для фокуса

  // Fetch profiles (without email, as it's not in the profiles table)
  const { data: profiles, isLoading: isLoadingProfiles } = useQuery<Profile[]>({
    queryKey: ['profiles_for_chat'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, avatar_url');
      if (error) {
        console.error("Error fetching profiles for chat:", error);
        throw error;
      }
      return data || [];
    },
    enabled: isOpen,
  });

  // Fetch auth users (with email) from the all_auth_users view
  const { data: authUsers, isLoading: isLoadingAuthUsers } = useQuery<AllAuthUser[]>({
    queryKey: ['auth_users_for_chat'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('all_auth_users')
        .select('id, email');
      if (error) {
        console.error("Error fetching auth users for chat:", error);
        throw error;
      }
      return data || [];
    },
    enabled: isOpen,
  });

  const isLoadingUsers = isLoadingProfiles || isLoadingAuthUsers;

  // Combine profiles and auth users to get full user data including email
  const combinedUsers = useMemo(() => {
    if (!profiles || !authUsers) return [];
    const authMap = new Map(authUsers.map(au => [au.id, au.email]));
    return profiles.map(profile => ({
      ...profile,
      email: authMap.get(profile.id) || null,
    }));
  }, [profiles, authUsers]);

  const filteredUsers = useMemo(() => {
    if (!combinedUsers) return [];
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    const filtered = combinedUsers.filter(profile =>
      profile.id !== currentUser?.id &&
      (profile.first_name?.toLowerCase().includes(lowerCaseSearchTerm) ||
       profile.last_name?.toLowerCase().includes(lowerCaseSearchTerm) ||
       profile.email?.toLowerCase().includes(lowerCaseSearchTerm))
    );
    return filtered;
  }, [combinedUsers, searchTerm, currentUser]);

  useEffect(() => {
    if (!isOpen) {
      setTab('direct');
      setGroupName('');
      setSelectedUsers([]);
      setSearchTerm('');
      setIsCreating(false);
      setIsSearchInputFocused(false); // Сброс фокуса при закрытии
    }
  }, [isOpen]);

  const handleUserSelect = (userId: string) => {
    if (tab === 'direct') {
      setSelectedUsers(prev => {
        const newSelection = prev.includes(userId) ? [] : [userId];
        if (newSelection.length > 0) {
          const selectedProfile = filteredUsers.find(p => p.id === userId);
          if (selectedProfile) {
            setSearchTerm(selectedProfile.first_name || selectedProfile.email || '');
          }
        } else {
          setSearchTerm('');
        }
        setIsSearchInputFocused(false); // Закрыть список после выбора в прямом чате
        return newSelection;
      });
    } else { // group
      setSelectedUsers(prev =>
        prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
      );
      setSearchTerm(''); // Очистить поле поиска после добавления в группу
      // Не скрываем список, чтобы можно было добавить еще пользователей
    }
  };

  const handleCreateConversation = async () => {
    setIsCreating(true);
    try {
      let newConversationId: string | undefined;
      if (tab === 'direct') {
        if (selectedUsers.length !== 1) {
          showError('Для прямого чата выберите одного пользователя.');
          return;
        }
        newConversationId = await createDirectConversation(selectedUsers[0]);
      } else { // group
        if (!groupName.trim()) {
          showError('Название группы не может быть пустым.');
          return;
        }
        if (selectedUsers.length === 0) {
          showError('Для группового чата выберите хотя бы одного участника.');
          return;
        }
        newConversationId = await createGroupConversation(groupName, selectedUsers);
      }

      if (newConversationId) {
        onConversationCreated(newConversationId);
        onOpenChange(false);
      }
    } catch (err: any) {
      showError(err.message || 'Не удалось создать беседу.');
      console.error('Ошибка создания беседы:', err);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Начать новую беседу</DialogTitle>
        </DialogHeader>
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="direct">Прямой чат</TabsTrigger>
            <TabsTrigger value="group">Групповой чат</TabsTrigger>
          </TabsList>
          <TabsContent value="direct" className="mt-4 space-y-4">
            <p className="text-sm text-muted-foreground">Выберите пользователя для прямого чата.</p>
            <Command shouldFilter={false} className="rounded-lg border">
              <CommandInput
                placeholder="Поиск пользователей..."
                value={searchTerm}
                onValueChange={setSearchTerm}
                onFocus={() => setIsSearchInputFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchInputFocused(false), 150)} // Небольшая задержка для обработки клика
                className="h-9"
              />
              {(isSearchInputFocused || searchTerm) && (
                <CommandList className="max-h-60 overflow-y-auto">
                  {isLoadingUsers ? (
                    <CommandEmpty>Загрузка пользователей...</CommandEmpty>
                  ) : filteredUsers.length === 0 ? (
                    <CommandEmpty>Пользователи не найдены.</CommandEmpty>
                  ) : (
                    <CommandGroup>
                      {filteredUsers.map(profile => (
                        <CommandItem
                          key={profile.id}
                          onSelect={() => handleUserSelect(profile.id)}
                          className={cn(
                            "flex items-center gap-3 p-2 cursor-pointer",
                            selectedUsers.includes(profile.id) && "bg-muted"
                          )}
                        >
                          <Avatar className="h-8 w-8">
                            {profile.avatar_url ? (
                              <AvatarImage src={profile.avatar_url} alt={profile.first_name || profile.email || 'Пользователь'} />
                            ) : (
                              <AvatarFallback>
                                <UserIcon className="h-4 w-4" />
                              </AvatarFallback>
                            )}
                          </Avatar>
                          <span className="flex-1 text-sm">
                            {profile.first_name || profile.last_name || profile.email}
                          </span>
                          {selectedUsers.includes(profile.id) && <Check className="h-4 w-4 text-primary" />}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              )}
            </Command>
          </TabsContent>
          <TabsContent value="group" className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="group-name">Название группы</Label>
              <Input
                id="group-name"
                placeholder="Например, 'Команда разработки'"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
              />
            </div>
            <p className="text-sm text-muted-foreground">Выберите участников группы.</p>
            <Command shouldFilter={false} className="rounded-lg border">
              <CommandInput
                placeholder="Поиск пользователей..."
                value={searchTerm}
                onValueChange={setSearchTerm}
                onFocus={() => setIsSearchInputFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchInputFocused(false), 150)} // Небольшая задержка для обработки клика
                className="h-9"
              />
              {(isSearchInputFocused || searchTerm) && (
                <CommandList className="max-h-60 overflow-y-auto">
                  {isLoadingUsers ? (
                    <CommandEmpty>Загрузка пользователей...</CommandEmpty>
                  ) : filteredUsers.length === 0 ? (
                    <CommandEmpty>Пользователи не найдены.</CommandEmpty>
                  ) : (
                    <CommandGroup>
                      {filteredUsers.map(profile => (
                        <CommandItem
                          key={profile.id}
                          onSelect={() => handleUserSelect(profile.id)}
                          className={cn(
                            "flex items-center gap-3 p-2 cursor-pointer",
                            selectedUsers.includes(profile.id) && "bg-muted"
                          )}
                        >
                          <Avatar className="h-8 w-8">
                            {profile.avatar_url ? (
                              <AvatarImage src={profile.avatar_url} alt={profile.first_name || profile.email || 'Пользователь'} />
                            ) : (
                              <AvatarFallback>
                                <UserIcon className="h-4 w-4" />
                              </AvatarFallback>
                            )}
                          </Avatar>
                          <span className="flex-1 text-sm">
                            {profile.first_name || profile.last_name || profile.email}
                          </span>
                          {selectedUsers.includes(profile.id) && <Check className="h-4 w-4 text-primary" />}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              )}
            </Command>
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isCreating}>Отмена</Button>
          <Button onClick={handleCreateConversation} disabled={isCreating || selectedUsers.length === 0 || (tab === 'group' && !groupName.trim())}>
            {isCreating ? 'Создание...' : 'Создать беседу'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}