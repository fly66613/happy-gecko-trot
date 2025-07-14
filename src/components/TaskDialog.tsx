import { useState, useEffect } from "react";
import { TaskWithDate, Category, Priority } from "@/types";
import { useTaskMutations } from "@/hooks/useTaskMutations";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, startOfDay } from "date-fns";
import { ru } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface TaskDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onClose: () => void;
  task: TaskWithDate | null;
}

export function TaskDialog({ isOpen, onOpenChange, onClose, task }: TaskDialogProps) {
  const [text, setText] = useState("");
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState("09:00");
  const [category, setCategory] = useState<Category>("Сделать");
  const [priority, setPriority] = useState<Priority>("medium");

  const { createTask, updateTask, isCreating, isUpdating } = useTaskMutations();

  useEffect(() => {
    if (task) {
      setText(task.text);
      setDate(new Date(task.date + "T00:00:00"));
      setTime(task.time);
      setCategory(task.category);
      setPriority(task.priority);
    } else {
      setText("");
      setDate(new Date());
      setTime("09:00");
      setCategory("Сделать");
      setPriority("medium");
    }
  }, [task, isOpen]);

  const handleSave = () => {
    if (!text.trim() || !date) return;

    const taskData = {
      text: text.trim(),
      time: time,
      category: category,
      priority: priority,
      start_date: format(date, "yyyy-MM-dd"),
      // Recurrence is not supported in this simplified dialog
      recurrence_rule: 'none',
      recurrence_end_date: null,
    };

    const onSettled = () => {
        onOpenChange(false);
        onClose();
    };

    if (task) {
      updateTask({ updatedTask: { id: task.id, ...taskData } }, { onSettled });
    } else {
      createTask({ newTask: { ...taskData, completed: false, completed_instances: {}, deleted_instances: {} } }, { onSettled });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{task ? "Редактировать задачу" : "Создать задачу"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="text">Задача</Label>
            <Textarea id="text" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
                <Label>Дата</Label>
                <Popover>
                    <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("justify-start text-left font-normal", !date && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP", { locale: ru }) : <span>Выберите дату</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={setDate} initialFocus locale={ru} disabled={{ before: startOfDay(new Date()) }} /></PopoverContent>
                </Popover>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="time">Время</Label>
                <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
                <Label>Категория</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="Сделать">Сделать</SelectItem><SelectItem value="ВКС">ВКС</SelectItem><SelectItem value="Напомнить">Напомнить</SelectItem></SelectContent>
                </Select>
            </div>
            <div className="grid gap-2">
                <Label>Приоритет</Label>
                <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="low">Низкий</SelectItem><SelectItem value="medium">Средний</SelectItem><SelectItem value="high">Высокий</SelectItem></SelectContent>
                </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={handleSave} disabled={isCreating || isUpdating}>
            {isCreating || isUpdating ? "Сохранение..." : "Сохранить"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}