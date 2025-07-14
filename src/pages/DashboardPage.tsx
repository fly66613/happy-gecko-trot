import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabaseClient";
import { generateTasksForDateRange } from "@/lib/taskUtils";
import { Task, TaskWithDate } from "@/types";

import { DashboardHeader } from "@/components/DashboardHeader";
import { TaskSection } from "@/components/TaskSection";
import { TaskDialog } from "@/components/TaskDialog";
import { DeleteConfirmationDialog } from "@/components/DeleteConfirmationDialog";

import { addDays, startOfToday, endOfToday, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

export function DashboardPage() {
  const [isTaskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDate | null>(null);

  const today = startOfToday();
  const startDate = addDays(today, -7); // one week back for overdue
  const endDate = endOfMonth(addDays(today, 30)); // one month forward

  const { data: tasks = [], isLoading, refetch } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*');
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const allTasks = generateTasksForDateRange(tasks, startDate, endDate);

  const overdueTasks = allTasks.filter(t => new Date(t.date) < today && !t.completed);
  const todayTasks = allTasks.filter(t => new Date(t.date).toDateString() === today.toDateString());
  const tomorrowTasks = allTasks.filter(t => new Date(t.date).toDateString() === addDays(today, 1).toDateString());
  const thisWeekTasks = allTasks.filter(t => {
    const taskDate = new Date(t.date);
    const tomorrow = addDays(today, 1);
    const endOfWeekDate = endOfWeek(today, { weekStartsOn: 1 });
    return taskDate > tomorrow && taskDate <= endOfWeekDate;
  });
  const upcomingTasks = allTasks.filter(t => {
    const taskDate = new Date(t.date);
    const endOfWeekDate = endOfWeek(today, { weekStartsOn: 1 });
    return taskDate > endOfWeekDate;
  });

  const handleEdit = (task: TaskWithDate) => {
    setSelectedTask(task);
    setTaskDialogOpen(true);
  };

  const handleDelete = (task: TaskWithDate) => {
    setSelectedTask(task);
    setDeleteDialogOpen(true);
  };

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setSelectedTask(null);
      setTaskDialogOpen(false);
      setDeleteDialogOpen(false);
      refetch();
    }
  };

  return (
    <div className="flex-1 space-y-4 p-4 sm:p-8 pt-6">
      <DashboardHeader onAddTask={() => setTaskDialogOpen(true)} />
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 items-start">
        <TaskSection title="Просроченные" tasks={overdueTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На сегодня" tasks={todayTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На завтра" tasks={tomorrowTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На этой неделе" tasks={thisWeekTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="Предстоящие" tasks={upcomingTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
      </div>

      <TaskDialog
        isOpen={isTaskDialogOpen}
        onOpenChange={handleDialogClose}
        task={selectedTask}
      />
      <DeleteConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onOpenChange={handleDialogClose}
        task={selectedTask}
      />
    </div>
  );
}