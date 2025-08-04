"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskWithDate } from "@/types";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { format, addDays, startOfToday, isSameDay, parseISO, getDay } from "date-fns"; // Добавлен getDay
import { ru } from "date-fns/locale";

interface UpcomingWeekChartProps {
  tasks: TaskWithDate[];
  isLoading: boolean;
}

export function UpcomingWeekChart({ tasks, isLoading }: UpcomingWeekChartProps) {
  const data = useMemo(() => {
    const today = startOfToday();
    // Массив с точными сокращениями дней недели (0 = Воскресенье, 1 = Понедельник и т.д.)
    const dayNames = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

    const weekData = Array.from({ length: 7 }).map((_, i) => {
      const date = addDays(today, i);
      const dayTasks = tasks.filter(t => !t.completed && isSameDay(parseISO(t.date), date));
      return {
        name: dayNames[getDay(date)], // Используем наш собственный массив для получения имени дня
        date: format(date, "dd.MM"),
        Задачи: dayTasks.length,
      };
    });
    return weekData;
  }, [tasks]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Загрузка на неделю</CardTitle></CardHeader>
        <CardContent className="h-[320px] pt-6">
          <Skeleton className="h-full w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Загрузка на неделю</CardTitle>
      </CardHeader>
      <CardContent className="h-[320px] pt-6"> {/* Убедимся, что CardContent имеет нужную высоту */}
        <div style={{ width: '100%', height: '100%' }}> {/* Изменено на height: '100%' */}
          <ResponsiveContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "transparent" }}
                contentStyle={{
                  background: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "var(--radius)",
                }}
                labelFormatter={(value, payload) => `${value} (${payload[0]?.payload.date})`}
              />
              <defs>
                <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.9}/>
                  <stop offset="95%" stopColor="hsl(var(--secondary))" stopOpacity={0.6}/>
                </linearGradient>
              </defs>
              <Bar dataKey="Задачи" fill="url(#colorTasks)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}