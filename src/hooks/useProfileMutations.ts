import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Profile } from "@/types";
import { showSuccess, showError } from "@/utils/toast";
import { useAuth } from "@/components/Auth";

export const useProfileMutations = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const updateProfileMutation = useMutation({
    mutationFn: async (updates: Partial<Profile>) => {
      if (!user) throw new Error("Пользователь не авторизован");

      const { data, error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, ...updates }, { onConflict: 'id' }) // Используем upsert для создания или обновления
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] });
      showSuccess("Профиль обновлен.");
    },
    onError: (error) => {
      showError(`Ошибка обновления профиля: ${error.message}`);
    },
  });

  return {
    updateProfile: updateProfileMutation.mutate,
    isUpdatingProfile: updateProfileMutation.isPending,
  };
};