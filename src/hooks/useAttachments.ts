import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { showError, showSuccess } from "@/utils/toast";
import { useAuth } from "@/components/Auth";

export const useAttachments = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const bucketName = "task-attachments";

  const { data: attachments = [], isLoading, error } = useQuery({
    queryKey: ["attachments", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.storage.from(bucketName).list(user.id, {
        limit: 100, // Можно настроить лимит
        offset: 0,
        sortBy: { column: "name", order: "asc" },
      });

      if (error) {
        console.error("Error fetching attachments:", error);
        showError(`Ошибка загрузки вложений: ${error.message}`);
        throw new Error(error.message);
      }

      // Добавляем публичный URL к каждому файлу
      return data.map((file) => ({
        ...file,
        publicUrl: supabase.storage.from(bucketName).getPublicUrl(`${user.id}/${file.name}`).data.publicUrl,
      }));
    },
    enabled: !!user,
  });

  const deleteAttachmentMutation = useMutation({
    mutationFn: async (fileName: string) => {
      if (!user) throw new Error("Пользователь не авторизован");
      const { error } = await supabase.storage.from(bucketName).remove([`${user.id}/${fileName}`]);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attachments", user?.id] });
      showSuccess("Вложение удалено.");
    },
    onError: (error) => {
      showError(`Ошибка удаления вложения: ${error.message}`);
    },
  });

  return {
    attachments,
    isLoading,
    error,
    deleteAttachment: deleteAttachmentMutation.mutate,
    isDeleting: deleteAttachmentMutation.isPending,
  };
};