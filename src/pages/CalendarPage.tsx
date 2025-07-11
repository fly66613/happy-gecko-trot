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
import { Clock, Trash2, Pencil } from "lucide-react";
import { showSuccess, showError } from "@/utils/toast";
import { ThemeToggle } from "@/components/ThemeToggle";

interface Reminder {
  id: string;
  text: string;
  time: string;
}

interface ReminderWithDate extends Reminder {
  date: string;
}

const LOCAL_STORAGE_KEY = "calendar-reminders";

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
      return savedReminders ? JSON.parse(savedReminders) : {};
    } catch (error) {
      console.error("Failed to parse reminders from localStorage", error);
      return {};
    }
  });
  const [reminderText, setReminderText] = useState("");
  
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
      Notification.requestPermission().then(permission => {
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
      .filter(({ date, time }) => new Date(`${date}T${time}`) >= now)
      .sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`);
        const dateTimeB = new Date(`${b.date}T${b.time}`);
        return dateTimeA.getTime() - dateTimeB.getTime();
      });

    return allReminders;
  }, [reminders]);

  useEffect(() => {
    timeoutIds.current.forEach(timeoutId => clearTimeout(timeoutId));
    timeoutIds.current.clear();

    if ("Notification" in window && Notification.permission === "granted") {
      const upcoming = getUpcomingReminders();
      upcoming.forEach(reminder => {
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
      timeoutIds.current.forEach(timeoutId => clearTimeout(timeoutId));
    };
  }, [reminders, getUpcomingReminders]);

  const selectedDateKey = date ? format(date, "yyyy-MM-dd") : "";
  const selectedDateReminders = (reminders[selectedDateKey] || []).sort((a, b) =>
    a.time.localeCompare(b.time)
  );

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
    };
    setReminders((prev) => ({
      ...prev,
      [selectedDateKey]: [...(prev[selectedDateKey] || []), newReminder],
    }));
    setReminderText("");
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
    setDate(new Date(reminder.date + 'T00:00:00'));
  };

  const handleCancelEdit = () => {
    setEditingReminderId(null);
    setEditingReminderDate(null);
    setReminderText("");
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
    };

    setReminders((prev) => {
      const newReminders = { ...prev };
      const newDateKey = format(date, "yyyy-MM-dd");

      if (editingReminderDate !== newDateKey) {
        const oldDateReminders = (newReminders[editingReminderDate] || []).filter(
          (r) => r.id !== editingReminderId
        );
        if (oldDateReminders.length > 0) {
          newReminders[editingReminderDate] = oldDateReminders;
        } else {
          delete newReminders[editingReminderDate];
        }
        newReminders[newDateKey] = [...(newReminders[newDateKey] || []), updatedReminder];
      } else {
        newReminders[newDateKey] = (newReminders[newDateKey] || []).map((r) =>
          r.id === editingReminderId ? updatedReminder : r
        );
      }
      
      return newReminders;
    });

    showSuccess("Задача обновлена.");
    handleCancelEdit();
  };

  const datesWithReminders = Object.keys(reminders)
    .filter((key) => reminders[key]?.length > 0)
    .map((key) => {
      const [y, m, d] = key.split("-").map(Number);
      return new Date(y, m - 1, d);
    });

  const modifiers = { hasReminders: datesWithReminders };
  const modifiersStyles = {
    hasReminders: {
      color: "white",
      backgroundColor: "#16a34a",
    },
  };

  const upcomingReminders = getUpcomingReminders();
  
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
                <div className="flex w-32 space-x-1">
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
                {editingReminderId ? (
                  <>
                    <Button onClick={handleUpdateReminder} className="flex-1">Сохранить</Button>
                    <Button onClick={handleCancelEdit} variant="secondary" className="flex-1">Отмена</Button>
                  </>
                ) : (
                  <Button onClick={handleAddReminder} className="flex-1">Добавить</Button>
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
                        className="flex flex-col p-2 bg-secondary rounded-md gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="font-mono text-sm shrink-0">{reminder.time}</span>
                          <p className="text-sm break-words">{reminder.text}</p>
                        </div>
                        <div className="flex items-center justify-center shrink-0">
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

        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-bold mb-4 text-center">Ближайшие задачи</h2>
            {upcomingReminders.length > 0 ? (
              <Card className="border-0 shadow-none">
                <CardContent className="p-0">
                  <ScrollArea className="h-[888px]">
                    <ul className="p-4 space-y-3">
                      {upcomingReminders.map((reminder) => (
                        <li key={reminder.id} className="flex items-center gap-4 p-3 bg-secondary rounded-lg">
                          <div className="flex flex-col items-center justify-center p-2 rounded-md bg-background w-20 h-16 shrink-0">
                            <span className="text-xl font-bold text-primary">{format(new Date(reminder.date + 'T00:00:00'), 'd')}</span>
                            <span className="text-sm text-muted-foreground capitalize">{format(new Date(reminder.date + 'T00:00:00'), 'MMM', { locale: ru })}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate" title={reminder.text}>{reminder.text}</p>
                            <div className="flex items-center text-sm text-muted-foreground gap-2 mt-1">
                              <Clock className="h-4 w-4" />
                              <span>{reminder.time}</span>
                              <span className="hidden sm:inline">-</span>
                              <span className="hidden sm:inline capitalize">{format(new Date(reminder.date + 'T00:00:00'), 'EEEE', { locale: ru })}</span>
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
                Нет ближайших задач.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}