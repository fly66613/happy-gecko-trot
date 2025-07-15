import { useState, useEffect, useMemo } from "react";
import { useTasks } from "@/hooks/useTasks";
import { TaskWithDate, Priority } from "@/types";

import { DashboardHeader } from "@/components/DashboardHeader";
import { TaskSection } from "@/components/TaskSection";
import { TaskDialog } from "@/components/TaskDialog";
import { DeleteConfirmationDialog } from "@/components/DeleteConfirmationDialog";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { CategoryChart } from "@/components/dashboard/CategoryChart";
import { UpcomingWeekChart } from "@/components/dashboard/UpcomingWeekChart";
import { useAuth } from "@/components/Auth";

import { addDays, startOfToday, isBefore, isSameDay, isAfter, parseISO } from 'date-fns';

export default function DashboardPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isTaskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDate | null>(null);

  // Состояния для фильтров и сортировки
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedPriority, setSelectedPriority] = useState<Priority | "all">("all");
  const [sortBy, setSortBy] = useState<"date" | "priority" | "category" | "text">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [showCompletedTasks, setShowCompletedTasks] = useState<boolean>(false); // Новое состояние

  const { user, profile, loading: authLoading } = useAuth();
  const { tasks: allTasks, isLoading } = useTasks();

  // Определяем настройки дашборда, используя значения по умолчанию, если они не заданы
  const dashboardSettings = profile?.dashboard_settings || {
    showStatsCards: true,
    showUpcomingWeekChart: true,
    showCategoryChart: true,
    showOverdueTasks: true,
    showTodayTasks: true,
    showTomorrowTasks: true,
    showUpcomingTasks: true,
    showCompletedTasks: true, // Добавлено по умолчанию
  };

  useEffect(() => {
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000);
    return () => clearInterval(timerId);
  }, []);

  const filteredAndSortedTasks = useMemo(() => {
    let filtered = allTasks;

    // Фильтруем по статусу выполнения, если не выбрано "показать выполненные"
    if (!showCompletedTasks) {
      filtered = filtered.filter(t => !t.completed);
    }

    // Применение фильтров
    if (selectedCategory !== "all") {
      filtered = filtered.filter(task => task.category === selectedCategory);
    }
    if (selectedPriority !== "all") {
      filtered = filtered.filter(task => task.priority === selectedPriority);
    }

    // Применение поиска
    if (searchQuery.trim() !== "") {
      const lowerCaseQuery = searchQuery.toLowerCase();
      filtered = filtered.filter(task =>
        task.text.toLowerCase().includes(lowerCaseQuery) ||
        task.category.toLowerCase().includes(lowerCaseQuery) ||
        task.notes?.toLowerCase().includes(lowerCaseQuery)
      );
    }

    // Применение сортировки
    return filtered.sort((a, b) => {
      let compareValue = 0;
      switch (sortBy) {
        case "date":
          compareValue = new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime();
          break;
        case "priority":
          const priorityOrder: Record<Priority, number> = { high: 3, medium: 2, low: 1 };
          compareValue = priorityOrder[b.priority] - priorityOrder[a.priority]; // High first
          break;
        case "category":
          compareValue = a.category.localeCompare(b.category);
          break;
        case "text":
          compareValue = a.text.localeCompare(b.text);
          break;
      }
      return sortOrder === "asc" ? compareValue : -compareValue;
    });
  }, [allTasks, selectedCategory, selectedPriority, searchQuery, sortBy, sortOrder, showCompletedTasks]); // Добавлено showCompletedTasks

  const today = startOfToday();
  const tomorrow = addDays(today, 1);

  const overdueTasks = filteredAndSortedTasks.filter(t => !t.completed && isBefore(new Date(`${t.date}T${t.time}`), currentTime));
  
  const todayTasks = filteredAndSortedTasks.filter(t => 
    !t.completed &&
    isSameDay(parseISO(t.date), today) && 
    isAfter(new Date(`${t.date}T${t.time}`), currentTime)
  );

  const tomorrowTasks = filteredAndSortedTasks.filter(t => !t.completed && isSameDay(parseISO(t.date), tomorrow));
  
  const upcomingTasks = filteredAndSortedTasks.filter(t => {
    const taskDate = parseISO(t.date);
    const taskTime = new Date(`${t.date}T${t.time}`);
    
    const isTaskOverdue = isBefore(taskTime, currentTime);
    const isTaskToday = isSameDay(taskDate, today);
    const isTaskTomorrow = isSameDay(taskDate, tomorrow);

    return !t.completed && !isTaskOverdue && !isTaskToday && !isTaskTomorrow;
  });

  const completedTasks = filteredAndSortedTasks.filter(t => t.completed); // Новая категория для выполненных задач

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

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedPriority("all");
    setSortBy("date");
    setSortOrder("asc");
    setShowCompletedTasks(false); // Сбрасываем и этот фильтр
  };

  const stats = {
    totalActive: allTasks.filter(t => !t.completed).length, // Статистика всегда по активным задачам
    today: allTasks.filter(t => !t.completed && isSameDay(parseISO(t.date), today) && isAfter(new Date(`${t.date}T${t.time}`), currentTime)).length,
    tomorrow: allTasks.filter(t => !t.completed && isSameDay(parseISO(t.date), tomorrow)).length,
    overdue: allTasks.filter(t => !t.completed && isBefore(new Date(`${t.date}T${t.time}`), currentTime)).length,
    upcoming: allTasks.filter(t => {
      const taskDate = parseISO(t.date);
      const taskTime = new Date(`${t.date}T${t.time}`);
      const isTaskOverdue = isBefore(taskTime, currentTime);
      const isTaskToday = isSameDay(taskDate, today);
      const isTaskTomorrow = isSameDay(taskDate, tomorrow);
      return !t.completed && !isTaskOverdue && !isTaskToday && !isTaskTomorrow;
    }).length
  };

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <DashboardHeader
        onAddTask={() => {
          setSelectedTask(null);
          setTaskDialogOpen(true);
        }}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedPriority={selectedPriority}
        setSelectedPriority={setSelectedPriority}
        sortBy={sortBy}
        setSortBy={setSortBy}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
        onClearFilters={handleClearFilters}
        showCompletedTasks={showCompletedTasks} // Передаем
        setShowCompletedTasks={setShowCompletedTasks} // Передаем
      />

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
        {dashboardSettings.showCompletedTasks && showCompletedTasks && ( // Отображаем только если включено в настройках и в фильтре
          <TaskSection title="Выполненные" tasks={completedTasks} isLoading={isLoading} onEdit={handleEdit} onDelete={handleDelete} />
        )}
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