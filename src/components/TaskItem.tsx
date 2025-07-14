import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Clock, Pencil, Trash2, MoreHorizontal, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";
import { TaskWithDate, Category, Priority } from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTaskMutations } from "@/hooks/useTaskMutations";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const getCategoryStyle = (category: Category) => {
  switch (category) {
    case "ВКС": return "bg-blue-500 hover:bg-blue-600 text-white border-transparent";
    case "Сделать": return "bg-green-500 hover:bg-green-600 text-white border-transparent";
    case "Напомнить": return "bg-yellow-500 hover:bg-yellow-600 text-white border-transparent";
    default: return "";
  }
};

const getPriorityStyle = (priority: Priority) => {
  switch (priority) {
    case "high": return "bg-red-500 hover:bg-red-600 text-white border-transparent";
    case "medium": return "bg-orange-500 hover:bg-orange-600 text-white border-transparent";
    case "low": return "bg-gray-500 hover:bg-gray-600 text-white border-transparent";
    default: return "";
  }
};

const priorityLabels: Record<Priority, string> = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий"
};

interface TaskItemProps {
  task: TaskWithDate;
  variant?: 'full' | 'compact';
  onEdit?: (task: TaskWithDate) => void;
  onDelete?: (task: TaskWithDate) => void;
}

export function TaskItem({ task, variant = 'compact', onEdit, onDelete }: TaskItemProps) {
  const { toggleComplete } = useTaskMutations();
  const uniqueId = `task-${variant}-${task.id}-${task.date}`;

  return (
    <li className="flex items-start gap-4 p-3 bg-card rounded-lg group min-h-[5rem] border">
      <Checkbox id={uniqueId} checked={task.completed} onCheckedChange={() => toggleComplete(task)} className="mt-1" />
      
      {variant === 'full' && (
        <div className="flex flex-col items-center justify-center p-2 rounded-md bg-background w-20 h-16 shrink-0 border mt-1">
          <span className="text-xl font-bold text-primary">{format(new Date(task.date + "T00:00:00"), "d")}</span>
          <span className="text-sm text-muted-foreground capitalize">{format(new Date(task.date + "T00:00:00"), "MMM", { locale: ru })}</span>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <label 
          htmlFor={uniqueId} 
          className={cn(
            "font-semibold break-words cursor-pointer",
            { "line-through text-muted-foreground": task.completed }
          )} 
          title={task.text}
        >
          {task.text}
        </label>
        <div className="flex flex-col gap-1 mt-1 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>{task.time.substring(0, 5)}</span>
            {variant === 'compact' && (
                <span className="capitalize text-xs">, {format(new Date(task.date + "T00:00:00"), "d MMMM", { locale: ru })}</span>
            )}
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <Badge className={cn("text-xs", getCategoryStyle(task.category))}>{task.category}</Badge>
            <Badge className={cn("text-xs", getPriorityStyle(task.priority))}>{priorityLabels[task.priority]}</Badge>
          </div>
        </div>
        {task.file_name && task.file_url && (
          <a
            href={task.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-2 text-sm text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            <Paperclip className="h-4 w-4" />
            <span className="truncate max-w-[200px]">{task.file_name}</span>
          </a>
        )}
      </div>
      
      {variant === 'full' && onEdit && onDelete && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 transition-opacity opacity-25 group-hover:opacity-100">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" collisionPadding={8}>
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Pencil className="mr-2 h-4 w-4" />
              <span>Редактировать</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(task)}>
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Удалить</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {variant === 'compact' && (
        <div className="flex items-center shrink-0">
          <Button variant="ghost" size="icon" onClick={() => onEdit?.(task)} disabled={!onEdit}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete?.(task)} disabled={!onDelete}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
    </li>
  );
}