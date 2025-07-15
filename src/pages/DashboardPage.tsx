import { useState, useEffect } from "react";
import { useTasks } from "@/hooks/useTasks";
import { TaskWithDate } from "@/types";

import { DashboardHeader } from "@/components/DashboardHeader";
import { TaskSection } from "@/components/TaskSection";
import { TaskDialog } from "@/components/TaskDialog";
import { DeleteConfirmationDialog } from "@/components/DeleteConfirmationDialog";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { CategoryChart } from "@/components/dashboard/CategoryChart";
import { UpcomingWeekChart } from "@/components/dashboard/UpcomingWeekChart";
import { useAuth } from "@/components/Auth";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { addDays, startOfToday, isBefore, isSameDay, isAfter } from 'date-fns';

export default function DashboardPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isTaskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDate | null>(null);

  const { user, profile, loading: authLoading } = useAuth();

  // Определяем настройки дашборда, используя значения по умолчанию, если они не заданы
  const dashboardSettings = profile?.dashboard_settings || {
    showStatsCards: true,
    showUpcomingWeekChart: true,
    showCategoryChart: true,
    showOverdueTasks: true,
    showTodayTasks: true,
    showTomorrowTasks: true,
    showUpcomingTasks: true,
  };

  useEffect(() => {
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000);
    return () => clearInterval(timerId);
  }, []);

  const { tasks: allTasks, isLoading } = useTasks();

  const activeTasks = allTasks.filter(t => !t.completed);

  const today = startOfToday();
  const tomorrow = addDays(today, 1);

  const overdueTasks = activeTasks.filter(t => isBefore(new Date(`${t.date}T${t.time}`), currentTime));
  
  const todayTasks = activeTasks.filter(t => 
    isSameDay(new Date(t.date), currentTime) && 
    isAfter(new Date(`${t.date}T${t.time}`), currentTime)
  );

  const tomorrowTasks = activeTasks.filter(t => isSameDay(new Date(t.date), tomorrow));
  
  const upcomingTasks = activeTasks.filter(t => {
    const taskDate = new Date(t.date);
    const taskTime = new Date(`${t.date}T${t.time}`);
    
    const isTaskOverdue = isBefore(taskTime, currentTime);
    const isTaskToday = isSameDay(taskDate, today);
    const isTaskTomorrow = isSameDay(taskDate, tomorrow);

    return !isTaskOverdue && !isTaskToday && !isTaskTomorrow;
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

  const stats = {
    totalActive: activeTasks.length,
    today: todayTasks.length,
    tomorrow: tomorrowTasks.length, // Добавлено количество задач на завтра
    overdue: overdueTasks.length,
    upcoming: upcomingTasks.length
  };

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <DashboardHeader onAddTask={() => {
        setSelectedTask(null);
        setTaskDialogOpen(true);
      }} />

      <div className="space-y-4">
        {dashboardSettings.showStatsCards && <StatsCards stats={stats} isLoading={isLoading} />}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {dashboardSettings.showUpcomingWeekChart && (
            <div className="col-span-4">
              <UpcomingWeekChart tasks={allTasks} isLoading={isLoading} />
            </div>
          )}
          {dashboardSettings.showCategoryChart && (
            <div className="col-span-4 lg:col-span-3">
              <CategoryChart tasks={allTasks} isLoading={isLoading} />
            </div>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-start">
        {dashboardSettings.showOverdueTasks && <TaskSection title="Просроченные" tasks={overdueTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />}
        {dashboardSettings.showTodayTasks && <TaskSection title="На сегодня" tasks={todayTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />}
        {dashboardSettings.showTomorrowTasks && <TaskSection title="На завтра" tasks={tomorrowTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />}
        {dashboardSettings.showUpcomingTasks && <TaskSection title="Предстоящие" tasks={upcomingTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />}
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