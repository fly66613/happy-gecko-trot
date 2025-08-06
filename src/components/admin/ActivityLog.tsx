import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { showError } from "@/utils/toast";
import { LogIn, UserPlus } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

interface AuthActivity {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
}

export function ActivityLog() {
  const { data: activity, isLoading, error } = useQuery<AuthActivity[]>({
    queryKey: ["authActivity"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("all_auth_users") // Используем представление, которое уже есть
        .select("id, email, created_at, last_sign_in_at")
        .order('created_at', { ascending: false }) // Сортируем по дате создания
        .limit(10); // Последние 10 активностей

      if (error) throw new Error(error.message);

      // Объединяем события регистрации и входа
      const activities: AuthActivity[] = [];
      data.forEach(user => {
        activities.push({
          id: user.id,
          email: user.email,
          created_at: user.created_at,
          last_sign_in_at: user.last_sign_in_at,
        });
      });

      // Сортируем по последней активности (регистрация или вход)
      return activities.sort((a, b) => {
        const dateA = new Date(a.last_sign_in_at || a.created_at).getTime();
        const dateB = new Date(b.last_sign_in_at || b.created_at).getTime();
        return dateB - dateA;
      });
    },
    staleTime: 1000 * 30, // Cache for 30 seconds
  });

  if (isLoading) {
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Журнал активности</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    showError(`Не удалось загрузить журнал активности: ${error.message}`);
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Журнал активности</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-500">Ошибка: {error.message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-transparent shadow-none">
      <CardHeader>
        <CardTitle>Журнал активности</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activity && activity.length > 0 ? (
            activity.map((item) => (
              <div key={item.id} className="flex items-center gap-3 text-sm">
                {item.last_sign_in_at && new Date(item.last_sign_in_at).getTime() > new Date(item.created_at).getTime() ? (
                  <LogIn className="h-4 w-4 text-blue-500" />
                ) : (
                  <UserPlus className="h-4 w-4 text-green-500" />
                )}
                <div className="flex-1">
                  <p className="font-medium">{item.email}</p>
                  <p className="text-muted-foreground">
                    {item.last_sign_in_at && new Date(item.last_sign_in_at).getTime() > new Date(item.created_at).getTime()
                      ? `Вошел в систему: ${format(new Date(item.last_sign_in_at), 'dd.MM.yyyy HH:mm', { locale: ru })}`
                      : `Зарегистрирован: ${format(new Date(item.created_at), 'dd.MM.yyyy HH:mm', { locale: ru })}`}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground text-center py-4">Нет записей активности.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}