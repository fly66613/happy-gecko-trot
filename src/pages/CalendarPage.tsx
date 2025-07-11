import { useState, useEffect, useRef, useCallback } from "react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, Trash2, Pencil, Search } from "lucide-react";
import { showSuccess, showError } from "@/utils/toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Category = "ВКС" | "Сделать" | "Напомнить";

interface Reminder {
  id: string;
  text: string;
  time: string;
  completed: boolean;
  category: Category;
}

interface ReminderWithDate extends Reminder {
  date: string;
}

const LOCAL_STORAGE_KEY = "calendar-reminders";

const getCategoryStyle = (category: Category) => {
  switch (category) {
    case "ВКС":
      return "bg-blue-500 hover:bg-blue-600 text-white border-transparent";
    case "Сделать":
      return "bg-green-500 hover:bg-green-600 text-white border-transparent";
    case "Напомнить":
      return "bg-yellow-500 hover:bg-yellow-600 text-white border-transparent";
    default:
      return "";
  }
};

export default function CalendarPage() {
  const getRoundedTimeParts = () => {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    return {
      hour: String(hours).padStart(2, "0"),
      minute: String(minutes).padStart(2, "0"),
    };
  };

  const [date, setDate] = useState<Date | undefined>(new Date());
  const [reminders, setReminders] = useState<Record<string, Reminder[]>>(() => {
    try {
      const savedReminders = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedReminders) {
        const parsed = JSON.parse(savedReminders);
        Object.keys(parsed).forEach((dateKey) => {
          parsed[dateKey] = parsed[dateKey].map((r: any) => ({
            ...r,
            completed: r.completed ?? false,
            category: r.category ?? "Сделать",
          }));
        });
        return parsed;
      }
      return {};
    } catch (error) {
      console.error("Failed to parse reminders from localStorage", error);
      return {};
    }
  });
  const [reminderText, setReminderText] = useState("");
  const [reminderCategory, setReminderCategory] = useState<Category>("Сделать");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');

  const { hour: defaultHour, minute: defaultMinute } = getRoundedTimeParts();
  const [reminderHour, setReminderHour] = useState(defaultHour);
  const [reminderMinute, setReminderMinute] = useState(defaultMinute);

  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [editingReminderDate, setEditingReminderDate] = useState<string | null>(null);

  const timeoutIds = useRef(new Map<string, NodeJS.Timeout>());

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
          showSuccess("Уведомления включены!");
        } else {
          showError("Вы не разрешили уведомления.");
        }
      });
    }
  }, []);

  const getUpcomingReminders = useCallback((): ReminderWithDate[] => {
    const now = new Date();
    const allReminders: ReminderWithDate[] = Object.entries(reminders)
      .flatMap(([dateStr, reminderArray]) =>
        reminderArray.map((reminder) => ({
          ...reminder,
          date: dateStr,
        }))
      )
      .filter(
        (reminder) =>
          !reminder.completed &&
          new Date(`${reminder.date}T${reminder.time}`) >= now &&
          reminder.text.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`);
        const dateTimeB = new Date(`${b.date}T${b.time}`);
        return dateTimeA.getTime() - dateTimeB.getTime();
      });

    return allReminders;
  }, [reminders, searchQuery]);

  const getCompletedReminders = useCallback((): ReminderWithDate[] => {
    const allReminders: ReminderWithDate[] = Object.entries(reminders)
      .flatMap(([dateStr, reminderArray]) =>
        reminderArray.map((reminder) => ({
          ...reminder,
          date: dateStr,
        }))
      )
      .filter(
        (reminder) =>
          reminder.completed &&
          reminder.text.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`);
        const dateTimeB = new Date(`${b.date}T${b.time}`);
        return dateTimeB.getTime() - dateTimeA.getTime();
      });
    return allReminders;
  }, [reminders, searchQuery]);

  useEffect(() => {
    timeoutIds.current.forEach((timeoutId) => clearTimeout(timeoutId));
    timeoutIds.current.clear();

    if ("Notification" in window && Notification.permission === "granted") {
      const upcoming = getUpcomingReminders();
      upcoming.forEach((reminder) => {
        if (reminder.completed) return;
        const reminderDateTime = new Date(`${reminder.date}T${reminder.time}`);
        const msUntil = reminderDateTime.getTime() - new Date().getTime();

        if (msUntil > 0) {
          const timeoutId = setTimeout(() => {
            new Notification("Напоминание о задаче", {
              body: reminder.text,
            });
            timeoutIds.current.delete(reminder.id);
          }, msUntil);
          timeoutIds.current.set(reminder.id, timeoutId);
        }
      });
    }

    return () => {
      timeoutIds.current.forEach((timeoutId) => clearTimeout(timeoutId));
    };
  }, [reminders, getUpcomingReminders]);

  const selectedDateKey = date ? format(date, "yyyy-MM-dd") : "";
  const selectedDateReminders = (reminders[selectedDateKey] || [])
    .filter((r) => !r.completed && r.text.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => a.time.localeCompare(b.time));

  const hourSlots = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minuteSlots = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

  const handleAddReminder = () => {
    if (!reminderText.trim()) {
      showError("Текст напоминания не может быть пустым.");
      return;
    }
    if (!date) {
      showError("Пожалуйста, сначала выберите дату.");
      return;
    }

    const reminderTime = `${reminderHour}:${reminderMinute}`;
    const selectedDateTime = new Date(`${format(date, "yyyy-MM-dd")}T${reminderTime}`);
    if (selectedDateTime < new Date()) {
      showError("Нельзя добавить задачу на прошедшее время.");
      return;
    }

    const newReminder: Reminder = {
      id: new Date().toISOString(),
      text: reminderText.trim(),
      time: reminderTime,
      completed: false,
      category: reminderCategory,
    };
    setReminders((prev) => ({
      ...prev,
      [selectedDateKey]: [...(prev[selectedDateKey] || []), newReminder],
    }));
    setReminderText("");
    setReminderCategory("Сделать");
    const { hour, minute } = getRoundedTimeParts();
    setReminderHour(hour);
    setReminderMinute(minute);
    setDate(new Date());
    showSuccess(`Задача добавлена на ${format(date, "PPP", { locale: ru })}`);
  };

  const handleDeleteReminder = (reminderId: string, reminderDate: string) => {
    setReminders((prev) => {
      const newReminders = { ...prev };
      const updatedRemindersForDate = (newReminders[reminderDate] || []).filter(
        (r) => r.id !== reminderId
      );
      if (updatedRemindersForDate.length > 0) {
        newReminders[reminderDate] = updatedRemindersForDate;
      } else {
        delete newReminders[reminderDate];
      }
      return newReminders;
    });
    showSuccess("Задача удалена.");
  };

  const handleStartEdit = (reminder: ReminderWithDate) => {
    setEditingReminderId(reminder.id);
    setEditingReminderDate(reminder.date);
    setReminderText(reminder.text);
    const [hour, minute] = reminder.time.split(":");
    setReminderHour(hour);
    setReminderMinute(minute);
    setReminderCategory(reminder.category);
    setDate(new Date(reminder.date + "T00:00:00"));
  };

  const handleCancelEdit = () => {
    setEditingReminderId(null);
    setEditingReminderDate(null);
    setReminderText("");
    setReminderCategory("Сделать");
    const { hour, minute } = getRoundedTimeParts();
    setReminderHour(hour);
    setReminderMinute(minute);
    setDate(new Date());
  };

  const handleUpdateReminder = () => {
    if (!editingReminderId || !editingReminderDate || !date) return;

    const reminderTime = `${reminderHour}:${reminderMinute}`;
    const selectedDateTime = new Date(`${format(date, "yyyy-MM-dd")}T${reminderTime}`);
    if (selectedDateTime < new Date()) {
      showError("Нельзя установить задачу на прошедшее время.");
      return;
    }

    const updatedReminder = {
      id: editingReminderId,
      text: reminderText.trim(),
      time: reminderTime,
      completed: false, // Reset completion status on edit
      category: reminderCategory,
    };

    setReminders((prev) => {
      const newReminders = { ...prev };
      const newDateKey = format(date, "yyyy-MM-dd");

      const oldDateReminders = (newReminders[editingReminderDate] || []).filter(
        (r) => r.id !== editingReminderId
      );
      if (oldDateReminders.length > 0) {
        newReminders[editingReminderDate] = oldDateReminders;
      } else {
        delete newReminders[editingReminderDate];
      }
      newReminders[newDateKey] = [...(newReminders[newDateKey] || []), updatedReminder];

      return newReminders;
    });

    showSuccess("Задача обновлена.");
    handleCancelEdit();
  };

  const handleToggleComplete = (reminderId: string, reminderDate: string) => {
    setReminders((prev) => {
      const newReminders = { ...prev };
      const remindersForDate = newReminders[reminderDate] || [];
      newReminders[reminderDate] = remindersForDate.map((r) =>
        r.id === reminderId ? { ...r, completed: !r.completed } : r
      );
      return newReminders;
    });
  };

  const datesByVKS: Date[] = [];
  const datesBySdelat: Date[] = [];
  const datesByNapomnit: Date[] = [];

  Object.entries(reminders).forEach(([dateKey, reminderArray]) => {
    if (reminderArray && reminderArray.some(r => !r.completed)) {
      const date = new Date(dateKey + "T00:00:00");
      const categoriesOnDay = new Set(reminderArray.filter(r => !r.completed).map(r => r.category));

      if (categoriesOnDay.has("ВКС")) {
        datesByVKS.push(date);
      } else if (categoriesOnDay.has("Сделать")) {
        datesBySdelat.push(date);
      } else if (categoriesOnDay.has("Напомнить")) {
        datesByNapomnit.push(date);
      }
    }
  });

  const modifiers = {
    hasVKS: datesByVKS,
    hasSdelat: datesBySdelat,
    hasNapomnit: datesByNapomnit,
  };

  const modifiersStyles = {
    hasVKS: {
      color: "white",
      backgroundColor: "#3b82f6",
    },
    hasSdelat: {
      color: "white",
      backgroundColor: "#22c55e",
    },
    hasNapomnit: {
      color: "white",
      backgroundColor: "#eab308",
    },
  };

  const upcomingReminders = getUpcomingReminders();
  const completedReminders = getCompletedReminders();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Задачи</h1>
        <ThemeToggle />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div className="space-y-8">
          <div className="flex justify-center">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              className="rounded-md"
              locale={ru}
              modifiers={modifiers}
              modifiersStyles={modifiersStyles}
              disabled={{ before: today }}
            />
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Textarea
                value={reminderText}
                onChange={(e) => setReminderText(e.target.value)}
                placeholder={editingReminderId ? "Редактировать задачу..." : "Добавить новую задачу..."}
              />
              <div className="flex space-x-2">
                <Select value={reminderCategory} onValueChange={(v) => setReminderCategory(v as Category)}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Категория" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Сделать">Сделать</SelectItem>
                    <SelectItem value="ВКС">ВКС</SelectItem>
                    <SelectItem value="Напомнить">Напомнить</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex flex-1 space-x-1">
                  <Select value={reminderHour} onValueChange={setReminderHour}>
                    <SelectTrigger>
                      <SelectValue placeholder="Час" />
                    </SelectTrigger>
                    <SelectContent>
                      {hourSlots.map((slot) => (
                        <SelectItem key={slot} value={slot}>
                          {slot}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={reminderMinute} onValueChange={setReminderMinute}>
                    <SelectTrigger>
                      <SelectValue placeholder="Мин" />
                    </SelectTrigger>
                    <SelectContent>
                      {minuteSlots.map((slot) => (
                        <SelectItem key={slot} value={slot}>
                          {slot}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex space-x-2">
                {editingReminderId ? (
                  <>
                    <Button onClick={handleUpdateReminder} className="flex-1">Сохранить</Button>
                    <Button onClick={handleCancelEdit} variant="secondary" className="flex-1">Отмена</Button>
                  </>
                ) : (
                  <Button onClick={handleAddReminder} className="w-full">Добавить</Button>
                )}
              </div>
            </div>
            {selectedDateReminders.length > 0 ? (
              <ScrollArea className="h-72 w-full rounded-md border">
                <div className="p-4">
                  <ul className="space-y-2">
                    {selectedDateReminders.map((reminder) => (
                      <li
                        key={reminder.id}
                        className="flex items-start p-2 bg-secondary rounded-md gap-2"
                      >
                        <Checkbox
                          id={`cb-day-${reminder.id}`}
                          checked={reminder.completed}
                          onCheckedChange={() => handleToggleComplete(reminder.id, selectedDateKey)}
                          className="mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <label
                            htmlFor={`cb-day-${reminder.id}`}
                            className={cn("text-sm break-words", {
                              "line-through text-muted-foreground": reminder.completed,
                            })}
                          >
                            {reminder.text}
                          </label>
                          <div className="flex items-center gap-2 text-muted-foreground mt-1">
                            <Clock className="h-4 w-4" />
                            <span className="font-mono text-sm">{reminder.time}</span>
                            <Badge className={cn("text-xs", getCategoryStyle(reminder.category))}>
                              {reminder.category}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center shrink-0">
                          <Button variant="ghost" size="icon" onClick={() => handleStartEdit({ ...reminder, date: selectedDateKey })}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteReminder(reminder.id, selectedDateKey)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollArea>
            ) : (
              <div className="h-72 w-full rounded-md border flex items-center justify-center">
                <p className="text-muted-foreground text-center">
                  На этот день задач нет.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-center">Задачи</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск задач..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'upcoming' | 'completed')} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upcoming">Ближайшие</TabsTrigger>
              <TabsTrigger value="completed">Выполненные</TabsTrigger>
            </TabsList>
            <TabsContent value="upcoming">
              {upcomingReminders.length > 0 ? (
                <Card className="border-0 shadow-none">
                  <CardContent className="p-0">
                    <ScrollArea className="h-[720px]">
                      <ul className="p-4 space-y-3">
                        {upcomingReminders.map((reminder) => (
                          <li key={reminder.id} className="flex items-center gap-4 p-3 bg-secondary rounded-lg">
                            <Checkbox
                              id={`cb-upc-${reminder.id}`}
                              checked={reminder.completed}
                              onCheckedChange={() => handleToggleComplete(reminder.id, reminder.date)}
                            />
                            <div className="flex flex-col items-center justify-center p-2 rounded-md bg-background w-20 h-16 shrink-0">
                              <span className="text-xl font-bold text-primary">{format(new Date(reminder.date + "T00:00:00"), "d")}</span>
                              <span className="text-sm text-muted-foreground capitalize">{format(new Date(reminder.date + "T00:00:00"), "MMM", { locale: ru })}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <label
                                htmlFor={`cb-upc-${reminder.id}`}
                                className={cn("font-semibold truncate", {
                                  "line-through text-muted-foreground": reminder.completed,
                                })}
                                title={reminder.text}
                              >
                                {reminder.text}
                              </label>
                              <div className="flex items-center text-sm text-muted-foreground gap-2 mt-1">
                                <Clock className="h-4 w-4" />
                                <span>{reminder.time}</span>
                                <Badge className={cn("text-xs", getCategoryStyle(reminder.category))}>
                                  {reminder.category}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex items-center shrink-0">
                              <Button variant="ghost" size="icon" onClick={() => handleStartEdit(reminder)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDeleteReminder(reminder.id, reminder.date)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </ScrollArea>
                  </CardContent>
                </Card>
              ) : (
                <p className="text-muted-foreground text-center pt-4">
                  {searchQuery ? "Задачи не найдены." : "Нет ближайших задач."}
                </p>
              )}
            </TabsContent>
            <TabsContent value="completed">
              {completedReminders.length > 0 ? (
                <Card className="border-0 shadow-none">
                  <CardContent className="p-0">
                    <ScrollArea className="h-[720px]">
                      <ul className="p-4 space-y-3">
                        {completedReminders.map((reminder) => (
                          <li key={reminder.id} className="flex items-center gap-4 p-3 bg-secondary rounded-lg">
                            <Checkbox
                              id={`cb-upc-${reminder.id}`}
                              checked={reminder.completed}
                              onCheckedChange={() => handleToggleComplete(reminder.id, reminder.date)}
                            />
                            <div className="flex flex-col items-center justify-center p-2 rounded-md bg-background w-20 h-16 shrink-0">
                              <span className="text-xl font-bold text-primary">{format(new Date(reminder.date + "T00:00:00"), "d")}</span>
                              <span className="text-sm text-muted-foreground capitalize">{format(new Date(reminder.date + "T00:00:00"), "MMM", { locale: ru })}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <label
                                htmlFor={`cb-upc-${reminder.id}`}
                                className={cn("font-semibold truncate", {
                                  "line-through text-muted-foreground": reminder.completed,
                                })}
                                title={reminder.text}
                              >
                                {reminder.text}
                              </label>
                              <div className="flex items-center text-sm text-muted-foreground gap-2 mt-1">
                                <Clock className="h-4 w-4" />
                                <span>{reminder.time}</span>
                                <Badge className={cn("text-xs", getCategoryStyle(reminder.category))}>
                                  {reminder.category}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex items-center shrink-0">
                              <Button variant="ghost" size="icon" onClick={() => handleStartEdit(reminder)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDeleteReminder(reminder.id, reminder.date)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </ScrollArea>
                  </CardContent>
                </Card>
              ) : (
                <p className="text-muted-foreground text-center pt-4">
                  {searchQuery ? "Задачи не найдены." : "Нет выполненных задач."}
                </p>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}