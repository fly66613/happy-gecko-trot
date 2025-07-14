import { useState } from "react";
import { Task } from "@/lib/types";
import { useTasks } from "@/hooks/useTasks";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { TaskForm } from "./TaskForm";

export function TaskItem({ task, variant = 'default', showControls = true }: { task: Task; variant?: 'default' | 'compact'; showControls?: boolean }) {
  const { deleteTask, updateTask } = useTasks();
  const [isEditing, setIsEditing] = useState(false);

  const handleToggle = () => {
    updateTask({ ...task, completed: !task.completed });
  };

  if (isEditing) {
    return <TaskForm existingTask={task} onFinished={() => setIsEditing(false)} />;
  }

  const isCompact = variant === 'compact';

  return (
    <li className={cn("group", task.completed && "opacity-50")}>
      <Card>
        <CardContent className="p-3 flex items-start gap-3">
          <Checkbox
            id={`task-${task.id}`}
            checked={task.completed}
            onCheckedChange={handleToggle}
            className="mt-1"
          />
          <div className="grid gap-1 flex-1">
            <label
              htmlFor={`task-${task.id}`}
              className={cn(
                "font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
                task.completed && "line-through"
              )}
            >
              {task.title}
            </label>
            {task.description && !isCompact && (
              <p className="text-sm text-muted-foreground">{task.description}</p>
            )}
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              {!isCompact && (
                <div className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{format(new Date(`${task.date}T00:00:00`), 'MMM d, yyyy')}</span>
                </div>
              )}
              {task.time && !isCompact && (
                <div className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{task.time}</span>
                </div>
              )}
            </div>
          </div>
          {showControls && (
            <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsEditing(true)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteTask(task.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  );
}