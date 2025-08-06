import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { showError, showSuccess } from "@/utils/toast";
import { useAuth } from "@/components/Auth";

export const useAdminMutations = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const updateIsAdminMutation = useMutation({
    mutationFn: async ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => {
      if (!currentUser || !currentUser.id) {
        throw new Error("Пользователь не авторизован.");
      }
      // Проверка, что текущий пользователь является администратором
      const { data: adminProfile, error: adminProfileError } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', currentUser.id)
        .single();

      if (adminProfileError || !adminProfile?.is_admin) {
        throw new Error("У вас нет прав администратора для выполнения этой операции.");
      }

      const { data, error } = await supabase
        .from("profiles")
        .update({ is_admin: isAdmin })
        .eq("id", userId)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] }); // Инвалидируем список профилей
      queryClient.invalidateQueries({ queryKey: ["profile", variables.userId] }); // Инвалидируем конкретный профиль
      showSuccess(`Статус администратора для пользователя ${data.first_name || data.last_name || data.id} обновлен.`);
    },
    onError: (error) => {
      showError(`Ошибка обновления статуса администратора: ${error.message}`);
    },
  });

  return {
    updateIsAdmin: updateIsAdminMutation.mutate,
    isUpdatingIsAdmin: updateIsAdminMutation.isPending,
  };
};