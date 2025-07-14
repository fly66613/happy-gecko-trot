import { TaskWithDate } from "@/types";
import { useTaskMutations } from "@/hooks/useTaskMutations";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "./ui/button";

interface DeleteConfirmationDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onClose: () => void;
  task: TaskWithDate | null;
}

export function DeleteConfirmationDialog({ isOpen, onOpenChange, onClose, task }: DeleteConfirmationDialogProps) {
  const { deleteTask } = useTaskMutations();

  const handleDelete = (deleteSeries: boolean) => {
    if (!task) return;
    deleteTask({ task, deleteSeries }, {
      onSuccess: () => {
        onOpenChange(false);
        onClose();
      }
    });
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Подтвердите удаление</AlertDialogTitle>
          <AlertDialogDescription>
            {task?.recurrence_rule !== 'none'
              ? "Это повторяющаяся задача. Вы хотите удалить только этот экземпляр или всю серию?"
              : "Вы уверены, что хотите удалить эту задачу?"}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="ghost">Отмена</Button>
          </AlertDialogCancel>
          {task?.recurrence_rule !== 'none' && (
            <AlertDialogAction onClick={() => handleDelete(false)}>
              Удалить только эту
            </AlertDialogAction>
          )}
          <AlertDialogAction onClick={() => handleDelete(true)}>
            {task?.recurrence_rule !== 'none' ? "Удалить всю серию" : "Удалить"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}