import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Task, TaskWithDate } from "@/types";
import { showSuccess, showError } from "@/utils/toast";

export const useTaskMutations = () => {
  const queryClient = useQueryClient();

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['reminders'] });
  };

  const onError = (error: Error) => {
    showError(error.message);
  };

  const createMutation = useMutation({
    mutationFn: async (newTask: Omit<Task, 'id' | 'created_at'>) => {
      const { data, error } = await supabase.from('reminders').insert([newTask]).select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess('Задача добавлена.');
    },
    onError,
  });

  const updateMutation = useMutation({
    mutationFn: async (updatedTask: Partial<Task> & { id: string }) => {
      const { data, error } = await supabase.from('reminders').update(updatedTask).eq('id', updatedTask.id).select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      onSuccess();
      showSuccess('Задача обновлена.');
    },
    onError,
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ task, deleteSeries }: { task: TaskWithDate, deleteSeries: boolean }) => {
      if (deleteSeries) {
        const { error } = await supabase.from('reminders').delete().eq('id', task.id);
        if (error) throw new Error(error.message);
      } else {
        const newDeletedInstances = { ...task.deleted_instances, [task.date]: true };
        const { error } = await supabase.from('reminders').update({ deleted_instances: newDeletedInstances }).eq('id', task.id);
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      onSuccess();
      showSuccess('Задача удалена.');
    },
    onError,
  });

  const toggleCompleteMutation = useMutation({
    mutationFn: async (task: TaskWithDate) => {
      let payload: Partial<Task>;
      if (task.recurrence_rule === 'none') {
        payload = { completed: !task.completed };
      } else {
        const newCompletedInstances = { ...task.completed_instances, [task.date]: !task.completed_instances[task.date] };
        payload = { completed_instances: newCompletedInstances };
      }
      const { error } = await supabase.from('reminders').update(payload).eq('id', task.id);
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