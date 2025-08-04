import { TaskWithDate } from "@/types";
import { TaskItem } from "@/components/TaskItem";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface TaskSectionProps {
  title: string;
  tasks: TaskWithDate[];
  isLoading: boolean;
  onEdit: (task: TaskWithDate) => void;
  onDelete: (task: TaskWithDate) => void;
}

export function TaskSection({ title, tasks, isLoading, onEdit, onDelete }: TaskSectionProps) {
  return (
    <Accordion type="single" collapsible defaultValue={title} className="w-full">
      <AccordionItem value={title}>
        <AccordionTrigger className="font-semibold text-lg px-4 py-2">
          {title} ({tasks.length})
        </AccordionTrigger>
        <AccordionContent className="p-2 max-h-96 overflow-y-auto"> {/* Добавлены max-h-96 и overflow-y-auto */}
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
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}