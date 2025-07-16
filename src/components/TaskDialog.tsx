import { useState, useEffect } from "react";
import { TaskWithDate, Priority, RecurrenceRule } from "@/types";
import { useTaskMutations } from "@/hooks/useTaskMutations";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar as CalendarIcon, Paperclip, X } from "lucide-react";
import { format, startOfDay, getDay, setDay, getDate, getMonth, setDate, setMonth } from "date-fns";
import { ru } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useCategories } from "./CategoryProvider";
import { useProjects } from "./ProjectProvider"; // Импорт useProjects

interface TaskDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onClose: () => void;
  task: TaskWithDate | null;
}

const daysOfWeek = [
  { name: "Вс", value: 0 },
  { name: "Пн", value: 1 },
  { name: "Вт", value: 2 },
  { name: "Ср", value: 3 },
  { name: "Чт", value: 4 },
  { name: "Пт", value: 5 },
  { name: "Сб", value: 6 },
];

const months = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: format(new Date(2000, i, 1), "LLLL", { locale: ru }),
}));

export function TaskDialog({ isOpen, onOpenChange, onClose, task }: TaskDialogProps) {
  const { categories } = useCategories();
  const { projects } = useProjects(); // Используем хук useProjects
  const [text, setText] = useState("");
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [taskHour, setTaskHour] = useState("09");
  const [taskMinute, setTaskMinute] = useState("00");
  const [category, setCategory] = useState<string>("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [notes, setNotes] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null); // Новое состояние для project_id

  // Новые состояния для повторений
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>("none");
  const [recurrenceEndDate, setRecurrenceEndDate] = useState<Date | undefined>(undefined);
  const [repeatInterval, setRepeatInterval] = useState<number | undefined>(1);
  const [repeatDaysOfWeek, setRepeatDaysOfWeek] = useState<number[]>([]);
  const [repeatMonthDay, setRepeatMonthDay] = useState<number | undefined>(1);
  const [repeatMonth, setRepeatMonth] = useState<number | undefined>(1);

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
        setDate(new Date(task.start_date + "T00:00:00"));
        const [hour, minute] = task.time.split(":");
        setTaskHour(hour);
        setTaskMinute(minute);
        setCategory(task.category);
        setPriority(task.priority);
        setNotes(task.notes || "");
        clearFile();
        setRemoveExistingFile(false);
        setProjectId(task.project_id || null); // Устанавливаем project_id

        // Загрузка данных повторения
        setRecurrenceRule(task.recurrence_rule);
        setRecurrenceEndDate(task.recurrence_end_date ? new Date(task.recurrence_end_date + "T00:00:00") : undefined);
        setRepeatInterval(task.repeat_interval || 1);
        setRepeatDaysOfWeek(task.repeat_days_of_week || []);
        setRepeatMonthDay(task.repeat_month_day || getDate(new Date(task.start_date)));
        setRepeatMonth(task.repeat_month || getMonth(new Date(task.start_date)) + 1);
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
        setProjectId(projects.length > 0 ? projects[0].id : null); // Устанавливаем первый проект по умолчанию

        // Сброс данных повторения
        setRecurrenceRule("none");
        setRecurrenceEndDate(undefined);
        setRepeatInterval(1);
        setRepeatDaysOfWeek([getDay(new Date())]); // По умолчанию текущий день недели
        setRepeatMonthDay(getDate(new Date()));
        setRepeatMonth(getMonth(new Date()) + 1);
      }
    }
  }, [task, isOpen, categories, projects]); // Добавлен projects в зависимости

  const handleSave = () => {
    if (!text.trim() || !date || !category) return;

    const taskData: Omit<TaskWithDate, "id" | "created_at" | "user_id" | "date"> = {
      text: text.trim(),
      time: `${taskHour}:${taskMinute}`,
      category: category,
      priority: priority,
      start_date: format(date, "yyyy-MM-dd"),
      recurrence_rule: recurrenceRule,
      recurrence_end_date: recurrenceEndDate ? format(recurrenceEndDate, "yyyy-MM-dd") : null,
      notes: notes.trim() || null,
      completed: false, // Это поле будет обновляться отдельно для экземпляров
      completed_instances: task?.completed_instances || {},
      deleted_instances: task?.deleted_instances || {},
      repeat_interval: null,
      repeat_days_of_week: null,
      repeat_month_day: null,
      repeat_month: null,
      project_id: projectId, // Добавляем project_id
    };

    // Добавляем специфичные поля для правил повторения
    if (recurrenceRule === "custom_interval") {
      taskData.repeat_interval = repeatInterval || 1;
    } else if (recurrenceRule === "custom_weekly_days") {
      taskData.repeat_days_of_week = repeatDaysOfWeek.length > 0 ? repeatDaysOfWeek : null;
    } else if (recurrenceRule === "annually") {
      taskData.repeat_month_day = repeatMonthDay || 1;
      taskData.repeat_month = repeatMonth || 1;
    }

    const onSettled = () => {
        onOpenChange(false);
        onClose();
    };

    if (task) {
      updateTask({ updatedTask: { id: task.id, ...taskData }, file, removeFile: removeExistingFile }, { onSettled });
    } else {
      createTask({ newTask: taskData, file }, { onSettled });
    }
  };

  const hourSlots = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minuteSlots = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

  const handleDayOfWeekChange = (dayValue: number, checked: boolean) => {
    setRepeatDaysOfWeek(prev =>
      checked ? [...prev, dayValue].sort((a, b) => a - b) : prev.filter(d => d !== dayValue)
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{task ? "Редактировать задачу" : "Создать задачу"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2 py-4"> {/* Изменено с gap-4 на gap-2 */}
          <div className="grid gap-2">
            <Label htmlFor="text">Задача</Label>
            <Textarea id="text" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
                <Label>Дата начала</Label>
                <Popover>
                    <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("justify-start text-left font-normal", !date && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP", { locale: ru }) : <span>Выберите дату</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={setDate} initialFocus locale={ru} /></PopoverContent>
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
            <Label>Проект</Label>
            <Select value={projectId || ""} onValueChange={(v) => setProjectId(v === "null" ? null : v)}>
              <SelectTrigger><SelectValue placeholder="Выберите проект (необязательно)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="null">Без проекта</SelectItem>
                {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Повторение</Label>
            <Select value={recurrenceRule} onValueChange={(v) => setRecurrenceRule(v as RecurrenceRule)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Не повторять</SelectItem>
                <SelectItem value="daily">Ежедневно</SelectItem>
                <SelectItem value="custom_interval">Каждые X дней</SelectItem>
                <SelectItem value="weekly">Еженедельно</SelectItem>
                <SelectItem value="custom_weekly_days">По дням недели</SelectItem>
                <SelectItem value="monthly">Ежемесячно</SelectItem>
                <SelectItem value="annually">Ежегодно</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {recurrenceRule === "custom_interval" && (
            <div className="grid gap-2">
              <Label htmlFor="repeat-interval">Повторять каждые (дней)</Label>
              <Input
                id="repeat-interval"
                type="number"
                min="1"
                value={repeatInterval}
                onChange={(e) => setRepeatInterval(parseInt(e.target.value) || 1)}
              />
            </div>
          )}

          {recurrenceRule === "custom_weekly_days" && (
            <div className="grid gap-2">
              <Label>Повторять по дням недели</Label>
              <div className="flex flex-wrap gap-2">
                {daysOfWeek.map(day => (
                  <div key={day.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`day-${day.value}`}
                      checked={repeatDaysOfWeek.includes(day.value)}
                      onCheckedChange={(checked) => handleDayOfWeekChange(day.value, checked as boolean)}
                    />
                    <label htmlFor={`day-${day.value}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                      {day.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {recurrenceRule === "annually" && (
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="repeat-month">Месяц</Label>
                <Select value={String(repeatMonth)} onValueChange={(v) => setRepeatMonth(parseInt(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {months.map(m => <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="repeat-month-day">День месяца</Label>
                <Input
                  id="repeat-month-day"
                  type="number"
                  min="1"
                  max="31"
                  value={repeatMonthDay}
                  onChange={(e) => setRepeatMonthDay(parseInt(e.target.value) || 1)}
                />
              </div>
            </div>
          )}

          {recurrenceRule !== "none" && (
            <div className="grid gap-2">
              <Label>Дата окончания повторения (необязательно)</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("justify-start text-left font-normal", !recurrenceEndDate && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {recurrenceEndDate ? format(recurrenceEndDate, "PPP", { locale: ru }) : <span>Выберите дату</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={recurrenceEndDate}
                    onSelect={setRecurrenceEndDate}
                    initialFocus
                    locale={ru}
                    disabled={{ before: startOfDay(date || new Date()) }}
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}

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