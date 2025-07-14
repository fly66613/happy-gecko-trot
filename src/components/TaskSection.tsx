import { TaskWithDate } from "@/types";
import { TaskItem } from "@/components/TaskItem";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface TaskSectionProps {
  title: string;
  tasks: TaskWithDate[];
  isLoading: boolean;
  onEdit: (task: TaskWithDate) => void;
  onDelete: (task: TaskWithDate) => void;
}

export function TaskSection({ title, tasks, isLoading, onEdit, onDelete }: TaskSectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">{title} ({tasks.length})</h3>
      <Card className="h-full min-h-48">
        <CardContent className="p-2">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : tasks.length > 0 ? (
            <ul className="space-y-2">
              {tasks.map(task => (
                <TaskItem key={task.id + task.date} task={task} variant="compact" onEdit={onEdit} onDelete={onDelete} />
              ))}
            </ul>
          ) : (
            <div className="flex items-center justify-center h-full min-h-48">
                <p className="text-sm text-muted-foreground p-4 text-center">Нет задач</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}