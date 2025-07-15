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
import { Calendar as CalendarIcon, Paperclip, X } from "lucide-react";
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
  const [taskHour, setTaskHour] = useState("09"); // Изменено на отдельные состояния для часа и минуты
  const [taskMinute, setTaskMinute] = useState("00"); // Изменено на отдельные состояния для часа и минуты
  const [category, setCategory] = useState<string>("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [notes, setNotes] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);

  const { createTask, updateTask, isCreating, isUpdating } = useTaskMutations();

  const getRoundedTimeParts = () => {
    const now = new Date();
    const roundedMinutes = Math.ceil(now.getMinutes() / 10) * 10;
    const newDate = new Date(now.setMinutes(roundedMinutes));
    return {
      hour: String(newDate.getHours()).padStart(2, "0"),
      minute: String(newDate.getMinutes()).padStart(2, "0"),
    };
  };

  const clearFile = () => {
    setFile(null);
    const fileInput = document.getElementById('task-file-input') as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  useEffect(() => {
    if (isOpen) {
      if (task) {
        setText(task.text);
        setDate(new Date(task.date + "T00:00:00"));
        const [hour, minute] = task.time.split(":");
        setTaskHour(hour);
        setTaskMinute(minute);
        setCategory(task.category);
        setPriority(task.priority);
        setNotes(task.notes || "");
        clearFile();
        setRemoveExistingFile(false);
      } else {
        setText("");
        setDate(new Date());
        const { hour, minute } = getRoundedTimeParts();
        setTaskHour(hour);
        setTaskMinute(minute);
        setCategory(categories.length > 0 ? categories[0].name : "");
        setPriority("medium");
        setNotes("");
        clearFile();
        setRemoveExistingFile(false);
      }
    }
  }, [task, isOpen, categories]);

  const handleSave = () => {
    if (!text.trim() || !date || !category) return;

    const taskData = {
      text: text.trim(),
      time: `${taskHour}:${taskMinute}`, // Объединяем час и минуту
      category: category,
      priority: priority,
      start_date: format(date, "yyyy-MM-dd"),
      recurrence_rule: 'none',
      recurrence_end_date: null,
      notes: notes.trim() || null,
    };

    const onSettled = () => {
        onOpenChange(false);
        onClose();
    };

    if (task) {
      updateTask({ updatedTask: { id: task.id, ...taskData }, file, removeFile: removeExistingFile }, { onSettled });
    } else {
      createTask({ newTask: { ...taskData, completed: false, completed_instances: {}, deleted_instances: {} }, file }, { onSettled });
    }
  };

  const hourSlots = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minuteSlots = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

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
                <Label>Время</Label>
                <div className="flex items-center gap-2">
                    <Select value={taskHour} onValueChange={setTaskHour}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>{hourSlots.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                    <span>:</span>
                    <Select value={taskMinute} onValueChange={setTaskMinute}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>{minuteSlots.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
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
          <div className="grid gap-2">
            <Label htmlFor="task-file-input">Файл</Label>
            {task?.file_name && !removeExistingFile && !file ? (
              <div className="flex items-center justify-between text-sm p-2 bg-muted rounded-md">
                <a href={task.file_url!} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 truncate">
                  <Paperclip className="h-4 w-4 shrink-0" />
                  <span className="truncate">{task.file_name}</span>
                </a>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setRemoveExistingFile(true)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : file ? (
              <div className="flex items-center justify-between text-sm p-2 bg-muted rounded-md">
                <div className="flex items-center gap-2 truncate">
                  <Paperclip className="h-4 w-4 shrink-0" />
                  <span className="truncate">{file.name}</span>
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={clearFile}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Input id="task-file-input" type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            )}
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