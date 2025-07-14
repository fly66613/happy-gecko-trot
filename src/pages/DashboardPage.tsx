import { useState } from "react";
import { useTasks } from "@/hooks/useTasks";
import { TaskWithDate } from "@/types";

import { DashboardHeader } from "@/components/DashboardHeader";
import { TaskSection } from "@/components/TaskSection";
import { TaskDialog } from "@/components/TaskDialog";
import { DeleteConfirmationDialog } from "@/components/DeleteConfirmationDialog";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { CategoryChart } from "@/components/dashboard/CategoryChart";
import { UpcomingWeekChart } from "@/components/dashboard/UpcomingWeekChart";

import { addDays, startOfToday, endOfWeek, isBefore, isSameDay, isAfter } from 'date-fns';

export default function DashboardPage() {
  const [isTaskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDate | null>(null);

  const { tasks: allTasks, isLoading } = useTasks();

  const today = startOfToday();

  const activeTasks = allTasks.filter(t => !t.completed);

  const overdueTasks = activeTasks.filter(t => isBefore(new Date(t.date), today));
  const todayTasks = activeTasks.filter(t => isSameDay(new Date(t.date), today));
  const tomorrowTasks = activeTasks.filter(t => isSameDay(new Date(t.date), addDays(today, 1)));
  const thisWeekTasks = activeTasks.filter(t => {
    const taskDate = new Date(t.date);
    const tomorrow = addDays(today, 1);
    const endOfWeekDate = endOfWeek(today, { weekStartsOn: 1 });
    return isAfter(taskDate, tomorrow) && !isAfter(taskDate, endOfWeekDate);
  });
  const upcomingTasks = activeTasks.filter(t => {
    const taskDate = new Date(t.date);
    const endOfWeekDate = endOfWeek(today, { weekStartsOn: 1 });
    return isAfter(taskDate, endOfWeekDate);
  });

  const handleEdit = (task: TaskWithDate) => {
    setSelectedTask(task);
    setTaskDialogOpen(true);
  };

  const handleDelete = (task: TaskWithDate) => {
    setSelectedTask(task);
    setDeleteDialogOpen(true);
  };

  const handleDialogClose = () => {
    setSelectedTask(null);
    setTaskDialogOpen(false);
    setDeleteDialogOpen(false);
  };

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <DashboardHeader onAddTask={() => {
        setSelectedTask(null);
        setTaskDialogOpen(true);
      }} />

      <div className="space-y-4">
        <StatsCards tasks={allTasks} isLoading={isLoading} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <div className="col-span-4">
            <UpcomingWeekChart tasks={allTasks} isLoading={isLoading} />
          </div>
          <div className="col-span-4 lg:col-span-3">
            <CategoryChart tasks={allTasks} isLoading={isLoading} />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 items-start">
        <TaskSection title="Просроченные" tasks={overdueTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На сегодня" tasks={todayTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На завтра" tasks={tomorrowTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На этой неделе" tasks={thisWeekTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="Предстоящие" tasks={upcomingTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
      </div>

      <TaskDialog
        isOpen={isTaskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        onClose={handleDialogClose}
        task={selectedTask}
      />
      <DeleteConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onClose={handleDialogClose}
        task={selectedTask}
      />
    </div>
  );
}