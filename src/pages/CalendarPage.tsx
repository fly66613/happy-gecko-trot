import { useState, useEffect, useRef, useMemo } from "react";
import { format, startOfDay, isAfter } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar as CalendarIcon, Search, Paperclip, X } from "lucide-react";
import { useTasks } from "@/hooks/useTasks";
import { useTaskMutations } from "@/hooks/useTaskMutations";
import { TaskWithDate, Priority, RecurrenceRule } from "@/types";
import { CustomCalendar } from "@/components/CustomCalendar"; // Изменено на CustomCalendar
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, getContrastColor } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
import { Skeleton } from "@/components/ui/skeleton";
import { TaskItem } from "@/components/TaskItem";
import { useCategories } from "@/components/CategoryProvider";
import { showSuccess } from "@/utils/toast";

export default function CalendarPage() {
  const { categories, isLoading: isLoadingCategories } = useCategories();
  
  const getRoundedTimeParts = () => {
    const now = new Date();
    return {
      hour: String(now.getHours()).padStart(2, "0"),
      minute: String(now.getMinutes()).padStart(2, "0"),
    };
  };

  const [date, setDate] = useState<Date | undefined>(new Date());
  const [taskText, setTaskText] = useState("");
  const [taskCategory, setTaskCategory] = useState<string>("");
  const [taskPriority, setTaskPriority] = useState<Priority>("medium");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | 'all'>('all');
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');
  const { hour: defaultHour, minute: defaultMinute } = getRoundedTimeParts();
  const [taskHour, setTaskHour] = useState(defaultHour);
  const [taskMinute, setTaskMinute] = useState(defaultMinute);
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>("none");
  const [recurrenceEndDate, setRecurrenceEndDate] = useState<Date | undefined>();
  const [file, setFile] = useState<File | null>(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);
  const [taskNotes, setTaskNotes] = useState<string>("");

  const [editingTask, setEditingTask] = useState<TaskWithDate | null>(null);
  const [deleteDialogState, setDeleteDialogState] = useState<{ open: boolean; task?: TaskWithDate }>({ open: false });

  const timeoutIds = useRef(new Map<string, NodeJS.Timeout>());
  const { tasks: allTaskInstances, isLoading: isLoadingTasks } = useTasks();
  const { createTask, isCreating, updateTask, deleteTask } = useTaskMutations();

  const isLoading = isLoadingTasks || isLoadingCategories;

  useEffect(() => {
    if (categories.length > 0 && !taskCategory) {
      setTaskCategory(categories[0].name);
    }
  }, [categories, taskCategory]);

  const filteredInstances = useMemo(() => {
    return allTaskInstances.filter(r => {
      const categoryMatch = categoryFilter === 'all' || r.category === categoryFilter;
      const searchMatch = r.text.toLowerCase().includes(searchQuery.toLowerCase());
      return categoryMatch && searchMatch;
    });
  }, [allTaskInstances, categoryFilter, searchQuery]);

  const upcomingTasks = useMemo(() => {
    const now = new Date();
    return filteredInstances
      .filter(r => !r.completed && isAfter(new Date(`${r.date}T${r.time}`), now))
      .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
  }, [filteredInstances]);

  const completedTasks = useMemo(() => filteredInstances
    .filter(r => r.completed)
    .sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${b.time}`).getTime()),
    [filteredInstances]
  );

  useEffect(() => {
    timeoutIds.current.forEach(clearTimeout);
    timeoutIds.current.clear();
    // Используем sonner для уведомлений
    upcomingTasks.forEach(task => {
      const msUntil = new Date(`${task.date}T${task.time}`).getTime() - new Date().getTime();
      if (msUntil > 0) {
        const timeoutId = setTimeout(() => {
          showSuccess(`Напоминание: ${task.text}`, {
            description: `Время: ${task.time.substring(0, 5)}, Категория: ${task.category}`,
            duration: 0,
          });
          timeoutIds.current.delete(task.id + task.date);
        }, msUntil);
        timeoutIds.current.set(task.id + task.date, timeoutId);
      }
    });
    return () => timeoutIds.current.forEach(clearTimeout);
  }, [upcomingTasks]);

  const clearFile = () => {
    setFile(null);
    const fileInput = document.getElementById('file-input') as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const resetForm = () => {
    setEditingTask(null);
    setTaskText("");
    const { hour, minute } = getRoundedTimeParts();
    setTaskHour(hour);
    setTaskMinute(minute);
    setTaskCategory(categories.length > 0 ? categories[0].name : "");
    setTaskPriority("medium");
    setRecurrenceRule("none");
    setRecurrenceEndDate(undefined);
    setDate(new Date());
    clearFile();
    setRemoveExistingFile(false);
    setTaskNotes("");
  };

  const handleSaveTask = () => {
    if (!taskText.trim() || !date || !taskCategory) return;

    const taskTime = `${taskHour}:${taskMinute}`;
    const newDateKey = format(date, "yyyy-MM-dd");

    const taskData = {
      text: taskText.trim(),
      time: taskTime,
      category: taskCategory,
      priority: taskPriority,
      recurrence_rule: recurrenceRule,
      recurrence_end_date: recurrenceEndDate ? format(recurrenceEndDate, "yyyy-MM-dd") : null,
      start_date: newDateKey,
      notes: taskNotes.trim() || null,
    };

    if (editingTask) {
      updateTask({ 
        updatedTask: { id: editingTask.id, ...taskData },
        file: file,
        removeFile: removeExistingFile
      }, { onSuccess: resetForm });
    } else {
      createTask({
        newTask: {
          ...taskData,
          completed: false,
          completed_instances: {},
          deleted_instances: {},
        },
        file: file,
      }, { onSuccess: resetForm });
    }
  };

  const handleStartEdit = (task: TaskWithDate) => {
    setEditingTask(task);
    setDate(new Date(task.date + "T00:00:00"));
    setTaskText(task.text);
    const [hour, minute] = task.time.split(":");
    setTaskHour(hour);
    setTaskMinute(minute);
    setTaskCategory(task.category);
    setTaskPriority(task.priority);
    setRecurrenceRule(task.recurrence_rule);
    setRecurrenceEndDate(task.recurrence_end_date ? new Date(task.recurrence_end_date + "T00:00:00") : undefined);
    clearFile();
    setRemoveExistingFile(false);
    setTaskNotes(task.notes || "");
  };

  const handleDelete = (task: TaskWithDate, deleteSeries: boolean) => {
    deleteTask({ task, deleteSeries }, {
      onSuccess: () => setDeleteDialogState({ open: false })
    });
  };

  const { modifiers, modifiersStyles } = useMemo(() => {
    const dayToFirstCategory: Record<string, string> = {};
    allTaskInstances.forEach(inst => {
        if (!inst.completed && !dayToFirstCategory[inst.date]) {
            dayToFirstCategory[inst.date] = inst.category;
        }
    });

    const mods: Record<string, Date[]> = {};
    const styles: Record<string, React.CSSProperties> = {};

    categories.forEach(cat => {
        const modifierName = `has${cat.id}`;
        mods[modifierName] = [];
        styles[modifierName] = {
            color: getContrastColor(cat.color),
            backgroundColor: cat.color,
        };
    });

    Object.entries(dayToFirstCategory).forEach(([dateKey, categoryName]) => {
        const category = categories.find(c => c.name === categoryName);
        if (category) {
            const modifierName = `has${category.id}`;
            if (mods[modifierName]) {
                mods[modifierName].push(new Date(dateKey + "T00:00:00"));
            }
        }
    });

    return { modifiers: mods, modifiersStyles: styles };
  }, [allTaskInstances, categories]);

  const hourSlots = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minuteSlots = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

  const renderLoadingSkeletons = (count: number) => (
    <div className="p-4 space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-3 bg-secondary rounded-lg min-h-[6rem]">
          <Skeleton className="h-5 w-5 rounded" />
          <Skeleton className="h-16 w-20 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="flex gap-2"><Skeleton className="h-5 w-16" /><Skeleton className="h-5 w-20" /></div>
          </div>
          <Skeleton className="h-8 w-8" />
        </div>
      ))}
    </div>
  );

  // Функция для отрисовки содержимого дня в календаре
  const renderDayContent = React.useCallback((day: Date, tasksForDay: TaskWithDate[]) => {
    const uniqueCategories = Array.from(new Set(tasksForDay.map(t => t.category)));
    const categoriesToDisplay = uniqueCategories.slice(0, 3); // Показываем до 3 точек

    return (
        <div className="flex gap-0.5">
            {categoriesToDisplay.map((categoryName, index) => {
                const category = categories.find(c => c.name === categoryName);
                if (category) {
                    return (
                        <span
                            key={index}
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: category.color }}
                            title={category.name}
                        />
                    );
                }
                return null;
            })}
            {uniqueCategories.length > 3 && (
                <span className="text-[8px] leading-none text-muted-foreground">...</span>
            )}
        </div>
    );
  }, [categories]);

  return (
    <>
      <div className="container mx-auto">
        <h1 className="text-3xl font-bold mb-6">Календарь Задач</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="space-y-8">
            <div className="flex justify-center">
                <CustomCalendar // Используем CustomCalendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    className="rounded-md border"
                    locale={ru}
                    modifiers={modifiers}
                    modifiersStyles={modifiersStyles}
                    disabled={{ before: startOfDay(new Date()) }}
                    tasks={allTaskInstances} // Передаем все задачи
                    dayContentRender={renderDayContent} // Передаем функцию для отрисовки содержимого дня
                />
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Textarea value={taskText} onChange={(e) => setTaskText(e.target.value)} placeholder={editingTask ? "Редактировать задачу..." : "Добавить новую задачу..."} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Select value={taskCategory} onValueChange={(v) => setTaskCategory(v)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Категория" /></SelectTrigger>
                    <SelectContent>{categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={taskPriority} onValueChange={(v) => setTaskPriority(v as Priority)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Приоритет" /></SelectTrigger>
                    <SelectContent><SelectItem value="low">Низкий</SelectItem><SelectItem value="medium">Средний</SelectItem><SelectItem value="high">Высокий</SelectItem></SelectContent>
                  </Select>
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
                  <Select value={recurrenceRule} onValueChange={(v) => setRecurrenceRule(v as RecurrenceRule)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Повторение" /></SelectTrigger>
                    <SelectContent><SelectItem value="none">Не повторять</SelectItem><SelectItem value="daily">Ежедневно</SelectItem><SelectItem value="weekly">Еженедельно</SelectItem><SelectItem value="monthly">Ежемесячно</SelectItem></SelectContent>
                  </Select>
                  {recurrenceRule !== 'none' && (
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full sm:col-span-2 justify-start text-left font-normal", !recurrenceEndDate && "text-muted-foreground")}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {recurrenceEndDate ? format(recurrenceEndDate, "PPP", { locale: ru }) : <span>Дата окончания</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={recurrenceEndDate} onSelect={setRecurrenceEndDate} initialFocus locale={ru} disabled={{ before: date || new Date() }} /></PopoverContent>
                    </Popover>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="taskNotes">Заметки</Label>
                  <Textarea id="taskNotes" value={taskNotes} onChange={(e) => setTaskNotes(e.target.value)} placeholder="Добавьте заметки к задаче (необязательно)..." />
                </div>
                <div className="pt-2 space-y-2">
                  <Label>Файл</Label>
                  {editingTask?.file_name && !removeExistingFile && !file ? (
                    <div className="flex items-center justify-between text-sm p-2 bg-muted rounded-md">
                      <a href={editingTask.file_url!} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 truncate">
                        <Paperclip className="h-4 w-4 shrink-0" />
                        <span className="truncate">{editingTask.file_name}</span>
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
                    <Input id="file-input" type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                  )}
                </div>
                <div className="flex space-x-2 pt-2"><Button onClick={handleSaveTask} className="flex-1" disabled={isCreating || isUpdating}>{editingTask ? "Сохранить" : "Добавить"}</Button>{editingTask && <Button onClick={resetForm} variant="secondary" className="flex-1">Отмена</Button>}</div>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-center">Все Задачи</h2>
            <div className="space-y-4">
              <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Поиск задач..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" /></div>
              <ToggleGroup type="single" value={categoryFilter} onValueChange={(value) => { if (value) setCategoryFilter(value); }} className="justify-start flex-wrap">
                <ToggleGroupItem value="all">Все</ToggleGroupItem>
                {categories.map(c => <ToggleGroupItem key={c.id} value={c.name}>{c.name}</ToggleGroupItem>)}
              </ToggleGroup>
            </div>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
              <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="upcoming">Предстоящие</TabsTrigger><TabsTrigger value="completed">Выполненные</TabsTrigger></TabsList>
              <TabsContent value="upcoming">{isLoading ? renderLoadingSkeletons(5) : upcomingTasks.length > 0 ? (<Card className="border-0 shadow-none"><CardContent className="p-0"><ScrollArea className="h-[660px]" type="always"><ul className="p-4 space-y-3">{upcomingTasks.map(r => <TaskItem key={r.id+r.date} task={r} variant="full" onEdit={handleStartEdit} onDelete={(task) => setDeleteDialogState({ open: true, task })} />)}</ul></ScrollArea></CardContent></Card>) : (<p className="text-muted-foreground text-center pt-4">{searchQuery || categoryFilter !== 'all' ? "Задачи не найдены." : "Нет предстоящих задач."}</p>)}</TabsContent>
              <TabsContent value="completed">{isLoading ? renderLoadingSkeletons(3) : completedTasks.length > 0 ? (<Card className="border-0 shadow-none"><CardContent className="p-0"><ScrollArea className="h-[660px]" type="always"><ul className="p-4 space-y-3">{completedTasks.map(r => <TaskItem key={r.id+r.date} task={r} variant="full" onEdit={handleStartEdit} onDelete={(task) => setDeleteDialogState({ open: true, task })} />)}</ul></ScrollArea></CardContent></Card>) : (<p className="text-muted-foreground text-center pt-4">{searchQuery || categoryFilter !== 'all' ? "Задачи не найдены." : "Нет выполненных задач."}</p>)}</TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
      <AlertDialog open={deleteDialogState.open} onOpenChange={(open) => setDeleteDialogState({ open })}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Подтвердите удаление</AlertDialogTitle><AlertDialogDescription>{deleteDialogState.task?.recurrence_rule !== 'none' ? "Это повторяющаяся задача. Вы хотите удалить только этот экземпляр или всю серию?" : "Вы уверены, что хотите удалить эту задачу?"}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            {deleteDialogState.task?.recurrence_rule !== 'none' && (<AlertDialogAction onClick={() => deleteDialogState.task && handleDelete(deleteDialogState.task, false)}>Удалить только эту</AlertDialogAction>)}
            <AlertDialogAction onClick={() => deleteDialogState.task && handleDelete(deleteDialogState.task, true)}>{deleteDialogState.task?.recurrence_rule !== 'none' ? "Удалить всю серию" : "Удалить"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}