import { useTaskMutations } from "@/hooks/useTaskMutations";
import { TaskWithDate } from "@/types";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pencil, Trash2, Calendar, Clock, Paperclip } from "lucide-react";

const priorityStyles: Record<string, string> = {
  low: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  high: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

const priorityDisplay: Record<string, string> = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
};

const categoryStyles: Record<string, string> = {
  "Сделать": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "ВКС": "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  "Напомнить": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
};

interface TaskItemProps {
  task: TaskWithDate;
  variant?: "full" | "compact";
  onEdit?: (task: TaskWithDate) => void;
  onDelete?: (task: TaskWithDate) => void;
  showControls?: boolean;
}

export function TaskItem({
  task,
  variant = "full",
  onEdit,
  onDelete,
  showControls = true,
}: TaskItemProps) {
  const { toggleComplete, isToggling } = useTaskMutations();

  const isCompact = variant === "compact";
  const isCompleted = task.recurrence_rule === 'none' ? task.completed : !!task.completed_instances[task.date];

  return (
    <li className={cn("group", isCompleted && "opacity-60")}>
      <Card>
        <CardContent className="p-3 flex items-start gap-3">
          <Checkbox
            id={`task-${task.id}-${task.date}`}
            checked={isCompleted}
            onCheckedChange={() => toggleComplete(task)}
            disabled={isToggling}
            className="mt-1"
          />
          <div className="grid gap-1.5 flex-1">
            <div className="md:flex md:items-start md:justify-between md:gap-4">
              <label
                htmlFor={`task-${task.id}-${task.date}`}
                className={cn(
                  "font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
                  isCompleted && "line-through"
                )}
              >
                {task.text}
              </label>
              <div className="mt-1.5 md:mt-0 flex-shrink-0 flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline" className={cn("border-transparent", categoryStyles[task.category])}>{task.category}</Badge>
                <Badge variant="outline" className={cn("border-transparent", priorityStyles[task.priority])}>{priorityDisplay[task.priority]}</Badge>
              </div>
            </div>

            {!isCompact && (
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{format(parseISO(task.date), "d MMMM yyyy", { locale: ru })}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{task.time}</span>
                </div>
                {task.file_url && (
                   <a href={task.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline">
                     <Paperclip className="h-3.5 w-3.5" />
                     <span>Вложение</span>
                   </a>
                )}
              </div>
            )}
          </div>

          {showControls && (
            <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {onEdit && (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(task)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {onDelete && (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onDelete(task)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  );
}