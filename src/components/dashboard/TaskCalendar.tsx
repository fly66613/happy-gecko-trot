"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskWithDate } from "@/types";
import { format, isSameDay, parseISO, isBefore, startOfDay } from "date-fns";
import { ru } from "date-fns/locale";
import { DayPicker } from "react-day-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, getContrastColor } from "@/lib/utils"; // Импорт getContrastColor
import { TaskItem } from "@/components/TaskItem";
import { useCategories } from "@/components/CategoryProvider"; // Импорт useCategories

interface TaskCalendarProps {
  tasks: TaskWithDate[];
  isLoading: boolean;
  onEditTask: (task: TaskWithDate) => void;
  onDeleteTask: (task: TaskWithDate) => void;
}

export function TaskCalendar({ tasks, isLoading, onEditTask, onDeleteTask }: TaskCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(undefined);
  const { categories } = useCategories(); // Получаем категории

  // Удаляем daysWithTasks, так как логика подсветки будет внутри компонента Day
  // const daysWithTasks = useMemo(() => {
  //   const dates = new Set<string>();
  //   tasks.forEach(task => {
  //     if (!task.completed) {
  //       dates.add(format(parseISO(task.date), 'yyyy-MM-dd'));
  //     }
  //   });
  //   return Array.from(dates).map(d => parseISO(d));
  // }, [tasks]);

  const tasksForSelectedDay = useMemo(() => {
    if (!selectedDay) return [];
    return tasks
      .filter(task => isSameDay(parseISO(task.date), selectedDay) && !task.completed)
      .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
  }, [tasks, selectedDay]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Календарь задач</CardTitle></CardHeader>
        <CardContent className="flex justify-center items-center h-[298px]"> {/* Изменено на h-[298px] */}
          <Skeleton className="h-full w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Календарь задач</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center h-[298px] overflow-y-auto"> {/* Добавлено h-[298px] и overflow-y-auto */}
        <DayPicker
          mode="single"
          selected={selectedDay}
          onSelect={setSelectedDay}
          showOutsideDays
          locale={ru}
          // Удалены modifiers и modifiersClassNames, так как стилизация будет в компоненте Day
          className="p-0"
          classNames={{
            months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
            month: "space-y-4",
            caption: "flex justify-center pt-1 relative items-center",
            caption_label: "text-sm font-medium",
            nav: "space-x-1 flex items-center",
            nav_button: cn(
              "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
            ),
            nav_button_previous: "absolute left-1",
            nav_button_next: "absolute right-1",
            table: "w-full border-collapse space-y-1",
            head_row: "flex",
            head_cell: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
            row: "flex w-full mt-2",
            cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-range-start)]:rounded-l-md [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
            day: cn(
              "h-9 w-9 p-0 font-normal aria-selected:opacity-100"
            ),
            day_range_start: "day-range-start",
            day_range_end: "day-range-end",
            day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
            day_today: "bg-accent text-accent-foreground",
            day_outside: "text-muted-foreground opacity-50",
            day_disabled: "text-muted-foreground opacity-50",
            day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
            day_hidden: "invisible",
          }}
          components={{
            Day: ({ date, displayMonth }) => {
              const tasksForDay = tasks
                .filter(task => isSameDay(parseISO(task.date), date) && !task.completed)
                .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
              
              const dayHasTasks = tasksForDay.length > 0;

              let highlightBgColor = '';
              let highlightTextColor = '';

              if (dayHasTasks) {
                const uniqueCategoriesOnDay = new Set(tasksForDay.map(t => t.category));
                if (uniqueCategoriesOnDay.size === 1) {
                  const categoryName = uniqueCategoriesOnDay.values().next().value;
                  const category = categories.find(c => c.name === categoryName);
                  if (category) {
                    highlightBgColor = category.color;
                    highlightTextColor = getContrastColor(category.color);
                  } else {
                    // Fallback to primary if category not found
                    highlightBgColor = 'hsl(var(--primary))';
                    highlightTextColor = 'hsl(var(--primary-foreground))';
                  }
                } else {
                  // Multiple categories, use primary theme color
                  highlightBgColor = 'hsl(var(--primary))';
                  highlightTextColor = 'hsl(var(--primary-foreground))';
                }
              }

              const isToday = isSameDay(date, new Date());
              const isSelected = selectedDay && isSameDay(date, selectedDay);

              const dayStyle: React.CSSProperties = {};
              if (dayHasTasks && !isSelected) { // Применяем цвет категории, только если день не выбран
                dayStyle.backgroundColor = highlightBgColor;
                dayStyle.color = highlightTextColor;
              }

              return (
                <Popover>
                  <PopoverTrigger asChild>
                    <div
                      className={cn(
                        "relative h-9 w-9 p-0 font-normal flex items-center justify-center rounded-md",
                        !isSameDay(date, displayMonth) && "text-muted-foreground opacity-50",
                        tasksForDay.length > 0 && "cursor-pointer",
                        isToday && "border border-primary", // Сохраняем рамку для сегодняшнего дня
                        isSelected && "bg-primary text-primary-foreground", // Сохраняем стиль для выбранного дня
                      )}
                      style={dayStyle} // Применяем динамический стиль
                    >
                      {format(date, "d")}
                      {dayHasTasks && (
                        <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-red-500" />
                      )}
                    </div>
                  </PopoverTrigger>
                  {tasksForDay.length > 0 && (
                    <PopoverContent className="w-80 p-4">
                      <h3 className="font-semibold mb-2">Задачи на {format(date, "d MMMM", { locale: ru })}:</h3>
                      <ul className="space-y-2 max-h-60 overflow-y-auto">
                        {tasksForDay.map(task => (
                          <TaskItem key={task.id + task.date} task={task} variant="compact" onEdit={onEditTask} onDelete={onDeleteTask} showControls={false} />
                        ))}
                      </ul>
                    </PopoverContent>
                  )}
                </Popover>
              );
            },
          }}
        />
      </CardContent>
    </Card>
  );
}