import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Profile, AllAuthUser } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User as UserIcon, Mail, Phone, Briefcase, Check, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { showError } from "@/utils/toast";
import { useAuth } from "@/components/Auth";
import { useAdminMutations } from "@/hooks/useAdminMutations";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useOnlineUsers } from "@/hooks/useOnlineUsers";

export function UserManagement() {
  const { user: currentUser } = useAuth();
  const { updateIsAdmin, isUpdatingIsAdmin } = useAdminMutations();
  const onlineUserIds = useOnlineUsers();

  const [selectedUser, setSelectedUser] = useState<Profile & { email: string | null } | null>(null);
  const [isUserDetailDialogOpen, setIsUserDetailDialogOpen] = useState(false);

  const { data: profiles, isLoading: isLoadingProfiles, error: profilesError } = useQuery<Profile[]>({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, patronymic, position, phone, avatar_url, is_admin");
      if (error) throw new Error(error.message);
      return data || [];
    },
  });

  const { data: allAuthUsers, isLoading: isLoadingAllAuthUsers, error: allAuthUsersError } = useQuery<AllAuthUser[]>({
    queryKey: ["all_auth_users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("all_auth_users")
        .select("id, email, created_at, last_sign_in_at");
      if (error) throw new Error(error.message);
      return data || [];
    },
  });

  const isLoading = isLoadingProfiles || isLoadingAllAuthUsers;
  const error = profilesError || allAuthUsersError;

  const users = useMemo(() => {
    if (isLoading || error) return [];
    return profiles?.map(profile => {
      const authUser = allAuthUsers?.find(au => au.id === profile.id);
      return {
        ...profile,
        email: authUser?.email || null,
        created_at: authUser?.created_at || null,
        last_sign_in_at: authUser?.last_sign_in_at || null,
      };
    }).sort((a, b) => {
      const nameA = a.first_name || a.email || '';
      const nameB = b.first_name || b.email || '';
      return nameA.localeCompare(nameB);
    }) || [];
  }, [profiles, allAuthUsers, isLoading, error]);

  const handleToggleAdmin = (userId: string, currentIsAdmin: boolean) => {
    updateIsAdmin({ userId, isAdmin: !currentIsAdmin });
  };

  const handleViewDetails = (user: Profile & { email: string | null }) => {
    setSelectedUser(user);
    setIsUserDetailDialogOpen(true);
  };

  if (isLoading) {
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Управление пользователями</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    showError(`Не удалось загрузить список пользователей: ${error.message}`);
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Управление пользователями</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-500">Ошибка: {error.message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Управление пользователями</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Пользователь</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Должность</TableHead>
                  <TableHead className="text-center">Админ</TableHead>
                  <TableHead className="text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length > 0 ? (
                  users.map((userProfile) => {
                    const isOnline = onlineUserIds.has(userProfile.id);
                    return (
                      <TableRow key={userProfile.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <Avatar className="h-9 w-9">
                                {userProfile.avatar_url ? (
                                  <AvatarImage src={userProfile.avatar_url} alt={`${userProfile.first_name} ${userProfile.last_name}`} />
                                ) : (
                                  <AvatarFallback>
                                    <UserIcon className="h-4 w-4" />
                                  </AvatarFallback>
                                )}
                              </Avatar>
                              {isOnline && (
                                <span className="absolute bottom-0 right-0 block h-2 w-2 rounded-full bg-green-500 ring-1 ring-background" />
                              )}
                            </div>
                            <div>
                              {userProfile.first_name || userProfile.last_name
                                ? `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim()
                                : `Пользователь (${userProfile.id.substring(0, 8)}...)`}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{userProfile.email}</TableCell>
                        <TableCell>{userProfile.position || '-'}</TableCell>
                        <TableCell className="text-center">
                          <Switch
                            checked={!!userProfile.is_admin}
                            onCheckedChange={() => handleToggleAdmin(userProfile.id, !!userProfile.is_admin)}
                            disabled={isUpdatingIsAdmin || userProfile.id === currentUser?.id} // Нельзя изменить свой статус админа
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleViewDetails(userProfile)}>
                            Детали
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-4">
                      Пользователи не найдены.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isUserDetailDialogOpen} onOpenChange={setIsUserDetailDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Детали пользователя</DialogTitle>
            <DialogDescription>
              Полная информация о выбранном пользователе.
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="grid gap-4 py-4">
              <div className="flex flex-col items-center gap-4">
                <Avatar className="h-24 w-24">
                  {selectedUser.avatar_url ? (
                    <AvatarImage src={selectedUser.avatar_url} alt={`${selectedUser.first_name} ${selectedUser.last_name}`} />
                  ) : (
                    <AvatarFallback className="text-muted-foreground text-4xl">
                      <UserIcon className="h-12 w-12" />
                    </AvatarFallback>
                  )}
                </Avatar>
                <h3 className="text-xl font-semibold">
                  {selectedUser.first_name || selectedUser.last_name
                    ? `${selectedUser.first_name || ''} ${selectedUser.last_name || ''}`.trim()
                    : selectedUser.email}
                </h3>
              </div>
              <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{selectedUser.email}</span>

                {selectedUser.position && (
                  <>
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedUser.position}</span>
                  </>
                )}
                {selectedUser.phone && (
                  <>
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedUser.phone}</span>
                  </>
                )}
                <Label className="col-span-1 text-muted-foreground">Фамилия:</Label>
                <span className="col-span-1">{selectedUser.last_name || '-'}</span>
                <Label className="col-span-1 text-muted-foreground">Имя:</Label>
                <span className="col-span-1">{selectedUser.first_name || '-'}</span>
                <Label className="col-span-1 text-muted-foreground">Отчество:</Label>
                <span className="col-span-1">{selectedUser.patronymic || '-'}</span>
                <Label className="col-span-1 text-muted-foreground">Администратор:</Label>
                <span className="col-span-1">{selectedUser.is_admin ? <Check className="h-4 w-4 text-green-500" /> : <X className="h-4 w-4 text-red-500" />}</span>
                <Label className="col-span-1 text-muted-foreground">Дата регистрации:</Label>
                <span className="col-span-1">{selectedUser.created_at ? new Date(selectedUser.created_at).toLocaleString() : '-'}</span>
                <Label className="col-span-1 text-muted-foreground">Последний вход:</Label>
                <span className="col-span-1">{selectedUser.last_sign_in_at ? new Date(selectedUser.last_sign_in_at).toLocaleString() : '-'}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}