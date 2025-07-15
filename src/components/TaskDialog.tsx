import { useState, useEffect } from "react";
import { TaskWithDate, Priority } from "@/types";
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
import { useCategories } from "./CategoryProvider";

interface TaskDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onClose: () => void;
  task: TaskWithDate | null;
}

export function TaskDialog({ isOpen, onOpenChange, onClose, task }: TaskDialogProps) {
  const { categories } = useCategories();
  const [text, setText] = useState("");
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState("09:00");
  const [category, setCategory] = useState<string>("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [notes, setNotes] = useState<string>(""); // Новое состояние для заметок

  const { createTask, updateTask, isCreating, isUpdating } = useTaskMutations();

  useEffect(() => {
    if (isOpen) {
      if (task) {
        setText(task.text);
        setDate(new Date(task.date + "T00:00:00"));
        setTime(task.time);
        setCategory(task.category);
        setPriority(task.priority);
        setNotes(task.notes || ""); // Устанавливаем заметки из задачи
      } else {
        setText("");
        setDate(new Date());
        setTime("09:00");
        setCategory(categories.length > 0 ? categories[0].name : "");
        setPriority("medium");
        setNotes(""); // Очищаем заметки для новой задачи
      }
    }
  }, [task, isOpen, categories]);

  const handleSave = () => {
    if (!text.trim() || !date || !category) return;

    const taskData = {
      text: text.trim(),
      time: time,
      category: category,
      priority: priority,
      start_date: format(date, "yyyy-MM-dd"),
      recurrence_rule: 'none',
      recurrence_end_date: null,
      notes: notes.trim() || null, // Добавляем заметки в данные задачи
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
                <Select value={category} onValueChange={(v) => setCategory(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                    </SelectContent>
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
          <div className="grid gap-2">
            <Label htmlFor="notes">Заметки</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Добавьте заметки к задаче (необязательно)..." />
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