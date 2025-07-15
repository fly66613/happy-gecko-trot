import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Task, TaskWithDate } from "@/types";
import { showSuccess, showError } from "@/utils/toast";
import { v4 as uuidv4 } from "uuid";
import { useAuth } from "@/components/Auth";

const getFileExtension = (filename: string) => {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) {
    return '';
  }
  return filename.substring(lastDot);
};

export const useTaskMutations = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["reminders", user?.id] });
  };

  const onError = (error: Error) => {
    showError(error.message);
  };

  const createMutation = useMutation({
    mutationFn: async ({
      newTask,
      file,
    }: {
      newTask: Omit<Task, "id" | "created_at" | "user_id" | "completed" | "completed_instances" | "deleted_instances"> & {
        completed: boolean;
        completed_instances: Record<string, boolean>;
        deleted_instances: Record<string, boolean>;
      };
      file?: File | null;
    }) => {
      if (!user) throw new Error("Пользователь не авторизован");

      let file_url: string | null = null;
      let file_name: string | null = null;

      if (file) {
        const extension = getFileExtension(file.name);
        const storageKey = `${user.id}/${uuidv4()}${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("task-attachments")
          .upload(storageKey, file);
        if (uploadError) throw new Error(`Ошибка загрузки файла: ${uploadError.message}`);

        const { data: urlData } = supabase.storage
          .from("task-attachments")
          .getPublicUrl(storageKey);
        file_url = urlData.publicUrl;
        file_name = file.name;
      }

      const { data, error } = await supabase
        .from("reminders")
        .insert([{ ...newTask, file_url, file_name, user_id: user.id }])
        .select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Задача добавлена.");
    },
    onError,
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      updatedTask,
      file,
      removeFile,
    }: {
      updatedTask: Partial<Task> & { id: string };
      file?: File | null;
      removeFile?: boolean;
    }) => {
      if (!user) throw new Error("Пользователь не авторизован");

      const { data: currentTask, error: fetchError } = await supabase
        .from("reminders")
        .select("file_url")
        .eq("id", updatedTask.id)
        .single();
      if (fetchError) throw new Error(`Не удалось получить текущую задачу: ${fetchError.message}`);

      const payload: Partial<Task> & { id: string } = { ...updatedTask };

      if ((removeFile || file) && currentTask.file_url) {
        const oldStorageKey = currentTask.file_url.split("/").pop();
        if (oldStorageKey) {
          await supabase.storage.from("task-attachments").remove([`${user.id}/${oldStorageKey}`]);
        }
        payload.file_url = null;
        payload.file_name = null;
      }

      if (file) {
        const extension = getFileExtension(file.name);
        const newStorageKey = `${user.id}/${uuidv4()}${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("task-attachments")
          .upload(newStorageKey, file);
        if (uploadError) throw new Error(`Ошибка загрузки файла: ${uploadError.message}`);

        const { data: urlData } = supabase.storage
          .from("task-attachments")
          .getPublicUrl(newStorageKey);
        payload.file_url = urlData.publicUrl;
        payload.file_name = file.name;
      }

      const { data, error } = await supabase
        .from("reminders")
        .update(payload)
        .eq("id", updatedTask.id)
        .select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Задача обновлена.");
    },
    onError,
  });

  const deleteMutation = useMutation({
    mutationFn: async ({
      task,
      deleteSeries,
    }: {
      task: TaskWithDate;
      deleteSeries: boolean;
    }) => {
      if (!user) throw new Error("Пользователь не авторизован");

      if (task.file_url) {
        const storageKey = task.file_url.split("/").pop();
        if (storageKey) {
          await supabase.storage.from("task-attachments").remove([`${user.id}/${storageKey}`]);
        }
      }

      if (deleteSeries) {
        const { error } = await supabase.from("reminders").delete().eq("id", task.id);
        if (error) throw new Error(error.message);
      } else {
        const newDeletedInstances = { ...task.deleted_instances, [task.date]: true };
        const { error } = await supabase
          .from("reminders")
          .update({ deleted_instances: newDeletedInstances })
          .eq("id", task.id);
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      onSuccess();
      showSuccess("Задача удалена.");
    },
    onError,
  });

  const toggleCompleteMutation = useMutation({
    mutationFn: async (task: TaskWithDate) => {
      let payload: Partial<Task>;
      if (task.recurrence_rule === "none") {
        payload = { completed: !task.completed };
      } else {
        const newCompletedInstances = {
          ...task.completed_instances,
          [task.date]: !task.completed_instances[task.date],
        };
        payload = { completed_instances: newCompletedInstances };
      }
      const { error } = await supabase.from("reminders").update(payload).eq("id", task.id);
      if (error) throw new Error(error.message);
    },
    onSuccess,
    onError,
  });

  return {
    createTask: createMutation.mutate,
    isCreating: createMutation.isPending,
    updateTask: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    deleteTask: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
    toggleComplete: toggleCompleteMutation.mutate,
    isToggling: toggleCompleteMutation.isPending,
  };
};