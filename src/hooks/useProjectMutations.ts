import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Project } from "@/types";
import { showSuccess, showError } from "@/utils/toast";
import { useAuth } from "@/components/Auth";

export const useProjectMutations = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["projects", user?.id] });
    queryClient.invalidateQueries({ queryKey: ["reminders", user?.id] }); // Задачи могут быть связаны с проектами
  };

  const onError = (error: Error) => {
    showError(error.message);
  };

  const createProjectMutation = useMutation({
    mutationFn: async (newProject: Omit<Project, "id" | "user_id" | "created_at">) => {
      if (!user) throw new Error("Пользователь не авторизован");
      const { data, error } = await supabase
        .from("projects")
        .insert([{ ...newProject, user_id: user.id }])
        .select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Проект создан.");
    },
    onError,
  });

  const updateProjectMutation = useMutation({
    mutationFn: async (updatedProject: Pick<Project, "id" | "name" | "description">) => {
      if (!user) throw new Error("Пользователь не авторизован");
      const { data, error } = await supabase
        .from("projects")
        .update({ name: updatedProject.name, description: updatedProject.description })
        .eq("id", updatedProject.id)
        .select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Проект обновлен.");
    },
    onError,
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (projectToDelete: Project) => {
      if (!user) throw new Error("Пользователь не авторизован");

      // Проверяем, есть ли задачи, связанные с этим проектом
      const { count, error: countError } = await supabase
        .from("reminders")
        .select("*", { count: "exact", head: true })
        .eq("project_id", projectToDelete.id)
        .eq("user_id", user.id);

      if (countError) throw new Error(`Ошибка проверки задач: ${countError.message}`);
      if (count && count > 0) {
        throw new Error("Нельзя удалить проект, который содержит задачи. Сначала перенесите или удалите задачи из этого проекта.");
      }

      const { error } = await supabase.from("projects").delete().eq("id", projectToDelete.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Проект удален.");
    },
    onError,
  });

  return {
    createProject: createProjectMutation.mutate,
    isCreatingProject: createProjectMutation.isPending,
    updateProject: updateProjectMutation.mutate,
    isUpdatingProject: updateProjectMutation.isPending,
    deleteProject: deleteProjectMutation.mutate,
    isDeletingProject: deleteProjectMutation.isPending,
  };
};