"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, DayContentProps, ClassNames } from "react-day-picker";
import { format, isSameMonth } from "date-fns";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { TaskWithDate } from "@/types";

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  className?: string;
  classNames?: ClassNames;
  showOutsideDays?: boolean;
  tasks?: TaskWithDate[]; // Новый пропс для задач
  dayContentRender?: (day: Date, tasksForDay: TaskWithDate[]) => React.ReactNode; // Новый пропс для кастомной отрисовки
};

function CustomCalendar({
  className,
  classNames,
  showOutsideDays = true,
  tasks = [],
  dayContentRender,
  ...props
}: CalendarProps) {
  // Группируем задачи по дате для эффективного поиска
  const tasksByDate = React.useMemo(() => {
    const map = new Map<string, TaskWithDate[]>();
    tasks.forEach(task => {
      const dateKey = format(new Date(task.date), 'yyyy-MM-dd');
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)?.push(task);
    });
    return map;
  }, [tasks]);

  // Определяем кастомный компонент для содержимого дня
  const CustomDayContent = React.useCallback(({ day, displayMonth }: DayContentProps) => {
    const dateKey = format(day, 'yyyy-MM-dd');
    const tasksForDay = tasksByDate.get(dateKey) || [];
    const isCurrentMonth = isSameMonth(day, displayMonth);

    return (
      <div className="relative flex flex-col items-center justify-center h-full w-full">
        {/* Оригинальный номер дня */}
        <span className="text-sm font-normal">{format(day, 'd')}</span>

        {/* Кастомное содержимое, если предоставлено и есть задачи на этот день */}
        {dayContentRender && tasksForDay.length > 0 && isCurrentMonth && (
          <div className="absolute bottom-0 left-0 right-0 flex justify-center items-center pb-0.5">
            {dayContentRender(day, tasksForDay)}
          </div>
        )}
      </div>
    );
  }, [tasksByDate, dayContentRender]);

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "flex justify-center pt-1 relative items-center",
        caption_label: "text-sm font-medium",
        nav: "space-x-1 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",
        table: "w-full border-collapse space-y-1",
        head_row: "flex",
        head_cell:
          "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
        row: "flex w-full mt-2",
        cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-range-start)]:rounded-l-md [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 w-9 p-0 font-normal aria-selected:opacity-100"
        ),
        day_range_start: "day-range-start",
        day_range_end: "day-range-end",
        day_selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        day_today: "bg-accent text-accent-foreground",
        day_outside: "day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
        day_disabled: "text-muted-foreground opacity-50",
        day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: ({ ...props }) => <ChevronLeft className="h-4 w-4" />,
        IconRight: ({ ...props }) => <ChevronRight className="h-4 w-4" />,
        DayContent: CustomDayContent, // Передаем кастомный DayContent компонент
      }}
      {...props}
    />
  );
}
CustomCalendar.displayName = "CustomCalendar";

export { CustomCalendar };