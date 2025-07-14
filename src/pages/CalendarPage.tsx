import { useState, useEffect, useRef, useMemo } from "react";
import { format, addDays, addWeeks, addMonths, startOfDay, isBefore, isEqual, isAfter, addYears, subDays } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar as CalendarIcon, Clock, Trash2, Pencil, Search, MoreHorizontal } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Calendar } from "@/components/ui/calendar";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { showSuccess, showError } from "@/utils/toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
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

type Category = "ВКС" | "Сделать" | "Напомнить";
type RecurrenceRule = "none" | "daily" | "weekly" | "monthly";
type Priority = "low" | "medium" | "high";

interface Reminder {
  id: string;
  created_at: string;
  text: string;
  time: string;
  completed: boolean;
  category: Category;
  priority: Priority;
  recurrence_rule: RecurrenceRule;
  start_date: string;
  recurrence_end_date?: string | null;
  completed_instances: Record<string, boolean>;
  deleted_instances: Record<string, boolean>;
}

interface ReminderWithDate extends Reminder {
  date: string;
}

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

export default function CalendarPage() {
  const getRoundedTimeParts = () => {
    const now = new Date();
    return {
      hour: String(now.getHours()).padStart(2, "0"),
      minute: String(now.getMinutes()).padStart(2, "0"),
    };
  };

  const [date, setDate] = useState<Date | undefined>(new Date());
  const [reminderText, setReminderText] = useState("");
  const [reminderCategory, setReminderCategory] = useState<Category>("Сделать");
  const [reminderPriority, setReminderPriority] = useState<Priority>("medium");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');
  const { hour: defaultHour, minute: defaultMinute } = getRoundedTimeParts();
  const [reminderHour, setReminderHour] = useState(defaultHour);
  const [reminderMinute, setReminderMinute] = useState(defaultMinute);
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>("none");
  const [recurrenceEndDate, setRecurrenceEndDate] = useState<Date | undefined>();

  const [editingReminder, setEditingReminder] = useState<ReminderWithDate | null>(null);
  const [deleteDialogState, setDeleteDialogState] = useState<{ open: boolean; reminder?: ReminderWithDate }>({ open: false });

  const timeoutIds = useRef(new Map<string, NodeJS.Timeout>());
  const queryClient = useQueryClient();

  const { data: masterReminders = [], isLoading, error: fetchError } = useQuery<Reminder[]>({
    queryKey: ['reminders'],
    queryFn: async () => {
      const { data, error } = await supabase.from('reminders').select('*');
      if (error) {
        console.error("Error fetching reminders:", error);
        throw new Error(error.message);
      }
      return data || [];
    },
  });

  useEffect(() => {
    if (fetchError) {
      showError(`Ошибка загрузки задач: ${fetchError.message}`);
    }
  }, [fetchError]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const allInstances = useMemo((): ReminderWithDate[] => {
    const instances: ReminderWithDate[] = [];
    const today = startOfDay(new Date());
    const rangeStart = subDays(today, 30);
    const rangeEnd = addYears(today, 1);

    (masterReminders || []).forEach(master => {
      const masterStartDate = startOfDay(new Date(master.start_date));
      
      if (master.recurrence_rule === 'none') {
        if (isAfter(masterStartDate, rangeEnd) || isBefore(masterStartDate, rangeStart)) return;
        if (master.deleted_instances[master.start_date]) return;
        instances.push({ ...master, date: master.start_date });
        return;
      }

      const recurrenceStopDate = master.recurrence_end_date ? startOfDay(new Date(master.recurrence_end_date)) : rangeEnd;
      let currentDate = masterStartDate;

      while (isBefore(currentDate, recurrenceStopDate) || isEqual(currentDate, recurrenceStopDate)) {
        if (isAfter(currentDate, rangeEnd)) break;

        if (isAfter(currentDate, rangeStart) || isEqual(currentDate, rangeStart)) {
          const dateKey = format(currentDate, 'yyyy-MM-dd');
          if (!master.deleted_instances[dateKey]) {
            instances.push({
              ...master,
              date: dateKey,
              completed: !!master.completed_instances[dateKey],
            });
          }
        }

        switch (master.recurrence_rule) {
          case 'daily': currentDate = addDays(currentDate, 1); break;
          case 'weekly': currentDate = addWeeks(currentDate, 1); break;
          case 'monthly': currentDate = addMonths(currentDate, 1); break;
          default: currentDate = addDays(recurrenceStopDate, 1); break;
        }
      }
    });
    return instances;
  }, [masterReminders]);

  const filteredInstances = useMemo(() => {
    return allInstances.filter(r => {
      const categoryMatch = categoryFilter === 'all' || r.category === categoryFilter;
      const searchMatch = r.text.toLowerCase().includes(searchQuery.toLowerCase());
      return categoryMatch && searchMatch;
    });
  }, [allInstances, categoryFilter, searchQuery]);

  const upcomingReminders = useMemo(() => {
    const now = new Date();
    const limitDate = addDays(now, 30);
    return filteredInstances
      .filter(r => {
        const reminderDateTime = new Date(`${r.date}T${r.time}`);
        return !r.completed && isAfter(reminderDateTime, now) && isBefore(reminderDateTime, limitDate);
      })
      .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
  }, [filteredInstances]);

  const completedReminders = useMemo(() => filteredInstances
    .filter(r => r.completed)
    .sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime()),
    [filteredInstances]
  );

  const selectedDateKey = date ? format(date, "yyyy-MM-dd") : "";
  const selectedDateReminders = useMemo(() => allInstances
    .filter(r => r.date === selectedDateKey && !r.completed)
    .sort((a, b) => a.time.localeCompare(b.time)),
    [allInstances, selectedDateKey]
  );

  useEffect(() => {
    timeoutIds.current.forEach(clearTimeout);
    timeoutIds.current.clear();
    if ("Notification" in window && Notification.permission === "granted") {
      upcomingReminders.forEach(reminder => {
        const msUntil = new Date(`${reminder.date}T${reminder.time}`).getTime() - new Date().getTime();
        if (msUntil > 0) {
          const timeoutId = setTimeout(() => {
            new Notification("Напоминание о задаче", { body: reminder.text });
            timeoutIds.current.delete(reminder.id + reminder.date);
          }, msUntil);
          timeoutIds.current.set(reminder.id + reminder.date, timeoutId);
        }
      });
    }
    return () => timeoutIds.current.forEach(clearTimeout);
  }, [upcomingReminders]);

  const resetForm = () => {
    setEditingReminder(null);
    setReminderText("");
    const { hour, minute } = getRoundedTimeParts();
    setReminderHour(hour);
    setReminderMinute(minute);
    setReminderCategory("Сделать");
    setReminderPriority("medium");
    setRecurrenceRule("none");
    setRecurrenceEndDate(undefined);
    setDate(new Date());
  };

  const createReminderMutation = useMutation({
    mutationFn: async (newReminder: Omit<Reminder, 'id' | 'created_at'>) => {
      const { data, error } = await supabase.from('reminders').insert([newReminder]).select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      showSuccess('Задача добавлена.');
      resetForm();
    },
    onError: (error) => showError(error.message),
  });

  const updateReminderMutation = useMutation({
    mutationFn: async (updatedReminder: Partial<Reminder> & { id: string }) => {
      const { data, error } = await supabase.from('reminders').update(updatedReminder).eq('id', updatedReminder.id).select();
      if (error) throw new Error(error.message);
      return data?.[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      showSuccess('Задача обновлена.');
      resetForm();
    },
    onError: (error) => showError(error.message),
  });

  const handleSaveReminder = () => {
    if (!reminderText.trim() || !date) return;

    const reminderTime = `${reminderHour}:${reminderMinute}`;
    const newDateKey = format(date, "yyyy-MM-dd");

    if (editingReminder) {
      updateReminderMutation.mutate({
        id: editingReminder.id,
        text: reminderText.trim(),
        time: reminderTime,
        category: reminderCategory,
        priority: reminderPriority,
        recurrence_rule: recurrenceRule,
        recurrence_end_date: recurrenceEndDate ? format(recurrenceEndDate, "yyyy-MM-dd") : null,
        start_date: newDateKey,
      });
    } else {
      createReminderMutation.mutate({
        text: reminderText.trim(),
        time: reminderTime,
        completed: false,
        category: reminderCategory,
        priority: reminderPriority,
        recurrence_rule: recurrenceRule,
        start_date: newDateKey,
        recurrence_end_date: recurrenceEndDate ? format(recurrenceEndDate, "yyyy-MM-dd") : null,
        completed_instances: {},
        deleted_instances: {},
      });
    }
  };

  const handleStartEdit = (reminder: ReminderWithDate) => {
    setEditingReminder(reminder);
    setDate(new Date(reminder.date + "T00:00:00"));
    setReminderText(reminder.text);
    const [hour, minute] = reminder.time.split(":");
    setReminderHour(hour);
    setReminderMinute(minute);
    setReminderCategory(reminder.category);
    setReminderPriority(reminder.priority);
    setRecurrenceRule(reminder.recurrence_rule);
    setRecurrenceEndDate(reminder.recurrence_end_date ? new Date(reminder.recurrence_end_date + "T00:00:00") : undefined);
  };

  const deleteReminderMutation = useMutation({
    mutationFn: async ({ reminder, deleteSeries }: { reminder: ReminderWithDate, deleteSeries: boolean }) => {
      if (deleteSeries) {
        const { error } = await supabase.from('reminders').delete().eq('id', reminder.id);
        if (error) throw new Error(error.message);
      } else {
        const newDeletedInstances = { ...reminder.deleted_instances, [reminder.date]: true };
        const { error } = await supabase.from('reminders').update({ deleted_instances: newDeletedInstances }).eq('id', reminder.id);
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      showSuccess('Задача удалена.');
      setDeleteDialogState({ open: false });
    },
    onError: (error) => showError(error.message),
  });

  const handleDelete = (reminder: ReminderWithDate, deleteSeries: boolean) => {
    deleteReminderMutation.mutate({ reminder, deleteSeries });
  };

  const toggleCompleteMutation = useMutation({
    mutationFn: async (reminder: ReminderWithDate) => {
      let payload: Partial<Reminder>;
      if (reminder.recurrence_rule === 'none') {
        payload = { completed: !reminder.completed };
      } else {
        const newCompletedInstances = { ...reminder.completed_instances, [reminder.date]: !reminder.completed_instances[reminder.date] };
        payload = { completed_instances: newCompletedInstances };
      }
      const { error } = await supabase.from('reminders').update(payload).eq('id', reminder.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
    onError: (error) => showError(error.message),
  });

  const handleToggleComplete = (reminder: ReminderWithDate) => {
    toggleCompleteMutation.mutate(reminder);
  };

  const datesByVKS: Date[] = [], datesBySdelat: Date[] = [], datesByNapomnit: Date[] = [];
  const dayToCategories: Record<string, Set<Category>> = {};

  allInstances.forEach(inst => {
    if (!inst.completed) {
      if (!dayToCategories[inst.date]) dayToCategories[inst.date] = new Set();
      dayToCategories[inst.date].add(inst.category);
    }
  });

  Object.entries(dayToCategories).forEach(([dateKey, categories]) => {
    const d = new Date(dateKey + "T00:00:00");
    if (categories.has("ВКС")) datesByVKS.push(d);
    else if (categories.has("Сделать")) datesBySdelat.push(d);
    else if (categories.has("Напомнить")) datesByNapomnit.push(d);
  });

  const modifiers = { hasVKS: datesByVKS, hasSdelat: datesBySdelat, hasNapomnit: datesByNapomnit };
  const modifiersStyles = {
    hasVKS: { color: "white", backgroundColor: "#3b82f6" },
    hasSdelat: { color: "white", backgroundColor: "#22c55e" },
    hasNapomnit: { color: "white", backgroundColor: "#eab308" },
  };

  const hourSlots = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minuteSlots = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

  const renderReminderItem = (reminder: ReminderWithDate, listId: string) => (
    <li key={reminder.id + reminder.date} className={cn(
      "flex items-center gap-4 p-3 bg-secondary rounded-lg",
      listId !== 'day' && 'group min-h-[6rem]'
    )}>
      <Checkbox id={`cb-${listId}-${reminder.id}-${reminder.date}`} checked={reminder.completed} onCheckedChange={() => handleToggleComplete(reminder)} />
      {listId !== 'day' && (
        <div className="flex flex-col items-center justify-center p-2 rounded-md bg-background w-20 h-16 shrink-0">
          <span className="text-xl font-bold text-primary">{format(new Date(reminder.date + "T00:00:00"), "d")}</span>
          <span className="text-sm text-muted-foreground capitalize">{format(new Date(reminder.date + "T00:00:00"), "MMM", { locale: ru })}</span>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <label 
          htmlFor={`cb-${listId}-${reminder.id}-${reminder.date}`} 
          className={cn(
            "font-semibold break-words",
            { "line-through text-muted-foreground": reminder.completed }
          )} 
          title={reminder.text}
        >
          {reminder.text}
        </label>
        <div className="flex flex-col gap-1 mt-1 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>{reminder.time}</span>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <Badge className={cn("text-xs", getCategoryStyle(reminder.category))}>{reminder.category}</Badge>
            <Badge className={cn("text-xs", getPriorityStyle(reminder.priority))}>{priorityLabels[reminder.priority]}</Badge>
          </div>
        </div>
      </div>
      
      {listId !== 'day' ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className={cn("h-8 w-8 shrink-0 transition-opacity opacity-25 group-hover:opacity-100")}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" collisionPadding={8}>
            <DropdownMenuItem onClick={() => handleStartEdit(reminder)}>
              <Pencil className="mr-2 h-4 w-4" />
              <span>Редактировать</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDeleteDialogState({ open: true, reminder })}>
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Удалить</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <div className="flex items-center shrink-0">
          <Button variant="ghost" size="icon" onClick={() => handleStartEdit(reminder)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteDialogState({ open: true, reminder })}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
    </li>
  );

  const renderLoadingSkeletons = (count: number) => (
    <div className="p-4 space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-3 bg-secondary rounded-lg min-h-[6rem]">
          <Skeleton className="h-5 w-5 rounded" />
          <Skeleton className="h-16 w-20 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
          <Skeleton className="h-8 w-8" />
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div className="container mx-auto p-4 md:p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Задачи</h1>
          <ThemeToggle />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="space-y-8">
            <div className="flex justify-center">
              <Calendar mode="single" selected={date} onSelect={setDate} className="rounded-md" locale={ru} modifiers={modifiers} modifiersStyles={modifiersStyles} disabled={{ before: startOfDay(new Date()) }} />
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Textarea value={reminderText} onChange={(e) => setReminderText(e.target.value)} placeholder={editingReminder ? "Редактировать задачу..." : "Добавить новую задачу..."} />
                <div className="flex flex-wrap gap-2">
                  <Select value={reminderCategory} onValueChange={(v) => setReminderCategory(v as Category)}>
                    <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Категория" /></SelectTrigger>
                    <SelectContent><SelectItem value="Сделать">Сделать</SelectItem><SelectItem value="ВКС">ВКС</SelectItem><SelectItem value="Напомнить">Напомнить</SelectItem></SelectContent>
                  </Select>
                  <Select value={reminderPriority} onValueChange={(v) => setReminderPriority(v as Priority)}>
                    <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Приоритет" /></SelectTrigger>
                    <SelectContent><SelectItem value="low">Низкий</SelectItem><SelectItem value="medium">Средний</SelectItem><SelectItem value="high">Высокий</SelectItem></SelectContent>
                  </Select>
                  <div className="flex flex-1 space-x-1 min-w-[120px]">
                    <Select value={reminderHour} onValueChange={setReminderHour}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{hourSlots.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                    <Select value={reminderMinute} onValueChange={setReminderMinute}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{minuteSlots.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={recurrenceRule} onValueChange={(v) => setRecurrenceRule(v as RecurrenceRule)}>
                    <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Повторение" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Не повторять</SelectItem><SelectItem value="daily">Ежедневно</SelectItem><SelectItem value="weekly">Еженедельно</SelectItem><SelectItem value="monthly">Ежемесячно</SelectItem>
                    </SelectContent>
                  </Select>
                  {recurrenceRule !== 'none' && (
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full sm:w-auto justify-start text-left font-normal", !recurrenceEndDate && "text-muted-foreground")}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {recurrenceEndDate ? format(recurrenceEndDate, "PPP", { locale: ru }) : <span>Дата окончания</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar mode="single" selected={recurrenceEndDate} onSelect={setRecurrenceEndDate} initialFocus locale={ru} disabled={{ before: date || new Date() }} />
                      </PopoverContent>
                    </Popover>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button onClick={handleSaveReminder} className="flex-1" disabled={createReminderMutation.isPending || updateReminderMutation.isPending}>{editingReminder ? "Сохранить" : "Добавить"}</Button>
                  {editingReminder && <Button onClick={resetForm} variant="secondary" className="flex-1">Отмена</Button>}
                </div>
              </div>
              {selectedDateReminders.length > 0 ? (
                <ScrollArea className="h-72 w-full rounded-md border"><div className="p-4"><ul className="space-y-2">{selectedDateReminders.map(r => renderReminderItem(r, 'day'))}</ul></div></ScrollArea>
              ) : (
                <div className="h-72 w-full rounded-md border flex items-center justify-center"><p className="text-muted-foreground text-center">На этот день задач нет.</p></div>
              )}
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-center">Задачи</h2>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Поиск задач..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
              </div>
              <ToggleGroup type="single" value={categoryFilter} onValueChange={(value) => { if (value) setCategoryFilter(value as Category | 'all'); }} className="justify-start flex-wrap">
                <ToggleGroupItem value="all">Все</ToggleGroupItem>
                <ToggleGroupItem value="ВКС">ВКС</ToggleGroupItem>
                <ToggleGroupItem value="Сделать">Сделать</ToggleGroupItem>
                <ToggleGroupItem value="Напомнить">Напомнить</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
              <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="upcoming">Ближайшие</TabsTrigger><TabsTrigger value="completed">Выполненные</TabsTrigger></TabsList>
              <TabsContent value="upcoming">
                {isLoading ? renderLoadingSkeletons(5) : upcomingReminders.length > 0 ? (
                  <Card className="border-0 shadow-none"><CardContent className="p-0"><ScrollArea className="h-[660px]" type="always"><ul className="p-4 space-y-3">{upcomingReminders.map(r => renderReminderItem(r, 'upcoming'))}</ul></ScrollArea></CardContent></Card>
                ) : (<p className="text-muted-foreground text-center pt-4">{searchQuery || categoryFilter !== 'all' ? "Задачи не найдены." : "Нет ближайших задач."}</p>)}
              </TabsContent>
              <TabsContent value="completed">
                {isLoading ? renderLoadingSkeletons(3) : completedReminders.length > 0 ? (
                  <Card className="border-0 shadow-none"><CardContent className="p-0"><ScrollArea className="h-[660px]" type="always"><ul className="p-4 space-y-3">{completedReminders.map(r => renderReminderItem(r, 'completed'))}</ul></ScrollArea></CardContent></Card>
                ) : (<p className="text-muted-foreground text-center pt-4">{searchQuery || categoryFilter !== 'all' ? "Задачи не найдены." : "Нет выполненных задач."}</p>)}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
      <AlertDialog open={deleteDialogState.open} onOpenChange={(open) => setDeleteDialogState({ open })}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Подтвердите удаление</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteDialogState.reminder?.recurrence_rule !== 'none'
                ? "Это повторяющаяся задача. Вы хотите удалить только этот экземпляр или всю серию?"
                : "Вы уверены, что хотите удалить эту задачу?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            {deleteDialogState.reminder?.recurrence_rule !== 'none' && (
              <AlertDialogAction onClick={() => deleteDialogState.reminder && handleDelete(deleteDialogState.reminder, false)}>Удалить только эту</AlertDialogAction>
            )}
            <AlertDialogAction onClick={() => deleteDialogState.reminder && handleDelete(deleteDialogState.reminder, true)}>
              {deleteDialogState.reminder?.recurrence_rule !== 'none' ? "Удалить всю серию" : "Удалить"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}