import React, { useState, useMemo } from "react";
import { format, isSameDay, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { useTasks } from "@/hooks/useTasks";
import { TaskWithDate } from "@/types";
import { TaskItem } from "@/components/TaskItem";
import { TaskDialog } from "@/components/TaskDialog";
import { DeleteConfirmationDialog } from "@/components/DeleteConfirmationDialog";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isTaskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDate | null>(null);

  const { tasks: allTasks, isLoading } = useTasks();

  const tasksForSelectedDate = useMemo(() => {
    if (!selectedDate) return [];
    return allTasks.filter(task =>
      isSameDay(parseISO(task.date), selectedDate)
    ).sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
  }, [allTasks, selectedDate]);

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

  const handleAddTask = () => {
    setSelectedTask(null);
    setTaskDialogOpen(true);
  };

  return (
    <div className="space-y-6 p-4 sm:p-8 pt-6">
      <h1 className="text-3xl font-bold">Календарь задач</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Calendar Section */}
        <div className="flex flex-col items-center justify-center rounded-md border p-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            className="rounded-md border"
            locale={ru}
          />
        </div>

        {/* Tasks for Selected Date Section */}
        <div className="rounded-md border p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">
              Задачи на {selectedDate ? format(selectedDate, "d MMMM yyyy", { locale: ru }) : "выбранную дату"}
            </h2>
            <Button onClick={handleAddTask} size="sm">
              <PlusCircle className="mr-2 h-4 w-4" />
              Добавить
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : tasksForSelectedDate.length > 0 ? (
            <ul className="space-y-2">
              {tasksForSelectedDate.map(task => (
                <TaskItem key={task.id + task.date} task={task} onEdit={handleEdit} onDelete={handleDelete} />
              ))}
            </ul>
          ) : (
            <div className="flex items-center justify-center h-full min-h-48">
              <p className="text-sm text-muted-foreground text-center py-4">Нет задач на эту дату.</p>
            </div>
          )}
        </div>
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