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
import { useAuth } from "@/components/Auth"; // Импортируем useAuth
import { Card, CardContent } from "@/components/ui/card"; // Импортируем Card и CardContent
import { Skeleton } from "@/components/ui/skeleton"; // Импортируем Skeleton

import { addDays, startOfToday, isBefore, isSameDay, isAfter } from 'date-fns';

export default function DashboardPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isTaskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDate | null>(null);

  const { user, profile, loading: authLoading } = useAuth(); // Получаем данные пользователя и профиля

  useEffect(() => {
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000); // Обновляем время каждые 10 секунд
    return () => clearInterval(timerId);
  }, []);

  const { tasks: allTasks, isLoading } = useTasks();

  const activeTasks = allTasks.filter(t => !t.completed);

  const today = startOfToday();
  const tomorrow = addDays(today, 1);

  // Просроченные задачи: время задачи раньше текущего времени
  const overdueTasks = activeTasks.filter(t => isBefore(new Date(`${t.date}T${t.time}`), currentTime));
  
  // Задачи на сегодня: дата задачи совпадает с сегодняшней, и время задачи позже текущего времени
  const todayTasks = activeTasks.filter(t => 
    isSameDay(new Date(t.date), currentTime) && 
    isAfter(new Date(`${t.date}T${t.time}`), currentTime)
  );

  // Задачи на завтра: дата задачи совпадает с завтрашней
  const tomorrowTasks = activeTasks.filter(t => isSameDay(new Date(t.date), tomorrow));
  
  // Предстоящие задачи: все активные задачи, которые не являются просроченными, не на сегодня и не на завтра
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
    overdue: overdueTasks.length,
    upcoming: upcomingTasks.length // Обновлено для отражения новой логики
  };

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <Card className="mb-6">
        <CardContent className="p-6">
          {authLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold">
                Привет, {profile?.full_name || user?.email || "Пользователь"}!
              </h2>
              {profile?.position && (
                <p className="text-muted-foreground text-lg">{profile.position}</p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <DashboardHeader onAddTask={() => {
        setSelectedTask(null);
        setTaskDialogOpen(true);
      }} />

      <div className="space-y-4">
        <StatsCards stats={stats} isLoading={isLoading} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <div className="col-span-4">
            <UpcomingWeekChart tasks={allTasks} isLoading={isLoading} />
          </div>
          <div className="col-span-4 lg:col-span-3">
            <CategoryChart tasks={allTasks} isLoading={isLoading} />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-start">
        <TaskSection title="Просроченные" tasks={overdueTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На сегодня" tasks={todayTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        <TaskSection title="На завтра" tasks={tomorrowTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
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