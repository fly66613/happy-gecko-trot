import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Category } from "@/types";
import { showSuccess, showError } from "@/utils/toast";
import { useAuth } from "@/components/Auth";

export const useCategoryMutations = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["categories", user?.id] });
    queryClient.invalidateQueries({ queryKey: ["reminders", user?.id] });
  };

  const onError = (error: Error) => {
    showError(error.message);
  };

  const createCategoryMutation = useMutation({
    mutationFn: async (newCategory: Omit<Category, "id" | "user_id">) => {
      if (!user) throw new Error("Пользователь не авторизован");
      const { data, error } = await supabase
        .from("categories")
        .insert([{ ...newCategory, user_id: user.id }])
        .select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Категория создана.");
    },
    onError,
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({
      updatedCategory,
      originalName,
    }: {
      updatedCategory: Pick<Category, "id" | "name" | "color">;
      originalName: string;
    }) => {
      if (!user) throw new Error("Пользователь не авторизован");

      // Если имя изменилось, обновляем все связанные задачи
      if (originalName !== updatedCategory.name) {
        const { error: taskUpdateError } = await supabase
          .from("reminders")
          .update({ category: updatedCategory.name })
          .eq("category", originalName)
          .eq("user_id", user.id);
        if (taskUpdateError) throw new Error(`Ошибка обновления задач: ${taskUpdateError.message}`);
      }

      const { data, error } = await supabase
        .from("categories")
        .update({ name: updatedCategory.name, color: updatedCategory.color })
        .eq("id", updatedCategory.id)
        .select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Категория обновлена.");
    },
    onError,
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (categoryToDelete: Category) => {
      if (!user) throw new Error("Пользователь не авторизован");

      const { count, error: countError } = await supabase
        .from("reminders")
        .select("*", { count: "exact", head: true })
        .eq("category", categoryToDelete.name)
        .eq("user_id", user.id);

      if (countError) throw new Error(`Ошибка проверки задач: ${countError.message}`);
      if (count && count > 0) {
        throw new Error("Нельзя удалить категорию, которая используется в задачах.");
      }

      const { error } = await supabase.from("categories").delete().eq("id", categoryToDelete.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Категория удалена.");
    },
    onError,
  });
  
  const createDefaultCategoriesMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Пользователь не авторизован");
      const defaults = [
        { name: 'Сделать', color: '#22c55e', user_id: user.id },
        { name: 'ВКС', color: '#3b82f6', user_id: user.id },
        { name: 'Напомнить', color: '#eab308', user_id: user.id },
      ];
      const { error } = await supabase.from('categories').insert(defaults);
      if (error) throw new Error(error.message);
    },
    onSuccess,
    onError,
  });

  return {
    createCategory: createCategoryMutation.mutate,
    isCreating: createCategoryMutation.isPending,
    updateCategory: updateCategoryMutation.mutate,
    isUpdating: updateCategoryMutation.isPending,
    deleteCategory: deleteCategoryMutation.mutate,
    isDeleting: deleteCategoryMutation.isPending,
    createDefaultCategories: createDefaultCategoriesMutation.mutate,
  };
};