import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Profile } from "@/types";
import { showSuccess, showError } from "@/utils/toast";
import { useAuth } from "@/components/Auth";
import { v4 as uuidv4 } from "uuid";

const getFileExtensionFromBlob = (blob: Blob): string => {
  const mimeType = blob.type;
  switch (mimeType) {
    case 'image/jpeg': return '.jpeg';
    case 'image/png': return '.png';
    case 'image/gif': return '.gif';
    case 'image/webp': return '.webp';
    default: return '.bin'; // Fallback for unknown types
  }
};

export const useProfileMutations = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const updateProfileMutation = useMutation({
    mutationFn: async (
      { updates, avatarFile, removeAvatar }: {
        updates: Partial<Profile>;
        avatarFile?: File | Blob | null; // Теперь может быть File или Blob
        removeAvatar?: boolean;
      }
    ) => {
      if (!user) throw new Error("Пользователь не авторизован");

      const payload: Partial<Profile> = { ...updates };

      // Fetch current profile to get existing avatar_url
      const { data: currentProfile, error: fetchError } = await supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 means no row found
        throw new Error(`Не удалось получить текущий профиль: ${fetchError.message}`);
      }

      // Handle existing avatar deletion if a new file is uploaded or removeAvatar is true
      if (currentProfile?.avatar_url && (removeAvatar || avatarFile)) {
        const oldStorageKey = currentProfile.avatar_url.split("/").pop();
        if (oldStorageKey) {
          const { error: deleteError } = await supabase.storage
            .from("avatars")
            .remove([`${user.id}/${oldStorageKey}`]);
          if (deleteError) console.error("Ошибка удаления старого аватара:", deleteError.message);
        }
      }

      // Handle new avatar upload
      if (avatarFile) {
        const extension = getFileExtensionFromBlob(avatarFile); // Используем новую утилиту
        const storageKey = `${user.id}/${uuidv4()}${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(storageKey, avatarFile, { // Supabase upload method accepts Blob directly
            cacheControl: '3600',
            upsert: false
          });
        if (uploadError) throw new Error(`Ошибка загрузки аватара: ${uploadError.message}`);

        const { data: urlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(storageKey);
        payload.avatar_url = urlData.publicUrl;
      } else if (removeAvatar) {
        payload.avatar_url = null;
      }

      const { data, error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, ...payload }, { onConflict: 'id' }) // Используем upsert для создания или обновления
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