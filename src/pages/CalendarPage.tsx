import { useState } from "react";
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
import { Clock, Trash2 } from "lucide-react";
import { showSuccess, showError } from "@/utils/toast";

interface Reminder {
  id: string;
  text: string;
  time: string;
}

export default function CalendarPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [reminders, setReminders] = useState<Record<string, Reminder[]>>({});
  const [reminderText, setReminderText] = useState("");
  const [reminderTime, setReminderTime] = useState("12:00");

  const selectedDateKey = date ? format(date, "yyyy-MM-dd") : "";
  const selectedDateReminders = (reminders[selectedDateKey] || []).sort((a, b) =>
    a.time.localeCompare(b.time)
  );

  const timeSlots = Array.from({ length: 24 * 12 }, (_, i) => {
    const totalMinutes = i * 5;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  });

  const handleAddReminder = () => {
    if (!reminderText.trim()) {
      showError("Текст напоминания не может быть пустым.");
      return;
    }
    if (!date) {
      showError("Пожалуйста, сначала выберите дату.");
      return;
    }
    if (!reminderTime) {
      showError("Пожалуйста, укажите время.");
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
    showSuccess(`Напоминание добавлено на ${format(date, "PPP", { locale: ru })}`);
  };

  const handleDeleteReminder = (reminderId: string) => {
    if (!date) return;

    setReminders((prev) => ({
      ...prev,
      [selectedDateKey]: prev[selectedDateKey].filter(
        (r) => r.id !== reminderId
      ),
    }));
    showSuccess("Напоминание удалено.");
  };

  return (
    <div className="container mx-auto p-4 md:p-8">
      <h1 className="text-3xl font-bold mb-6 text-center">Календарь с напоминаниями</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 flex justify-center">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            className="rounded-md border"
            locale={ru}
          />
        </div>
        <div className="md:col-span-1">
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Textarea
                    value={reminderText}
                    onChange={(e) => setReminderText(e.target.value)}
                    placeholder="Добавить новое напоминание..."
                  />
                  <div className="flex space-x-2">
                    <Select value={reminderTime} onValueChange={setReminderTime}>
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="Время" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots.map((slot) => (
                          <SelectItem key={slot} value={slot}>
                            {slot}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={handleAddReminder} className="flex-1">Добавить</Button>
                  </div>
                </div>
                {selectedDateReminders.length > 0 ? (
                  <ul className="space-y-2 pt-4">
                    {selectedDateReminders.map((reminder) => (
                      <li
                        key={reminder.id}
                        className="flex items-center justify-between p-2 bg-secondary rounded-md"
                      >
                        <div className="flex items-center space-x-2 flex-1 min-w-0">
                          <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="font-mono text-sm shrink-0">{reminder.time}</span>
                          <span className="flex-1 break-words">{reminder.text}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteReminder(reminder.id)}
                          className="shrink-0 ml-2"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-center pt-4">
                    На этот день напоминаний нет.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}