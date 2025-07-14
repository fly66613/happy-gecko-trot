"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskWithDate } from "@/types";
import { isToday, isPast, parseISO } from "date-fns";
import { AlertTriangle, CalendarCheck, CalendarClock, ListTodo } from "lucide-react";

interface StatsCardsProps {
  tasks: TaskWithDate[];
  isLoading: boolean;
}

const StatCard = ({ title, value, icon, isLoading }: { title: string; value: number; icon: React.ReactNode; isLoading: boolean; }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <Skeleton className="h-8 w-1/2" />
      ) : (
        <div className="text-2xl font-bold">{value}</div>
      )}
    </CardContent>
  </Card>
);

export function StatsCards({ tasks, isLoading }: StatsCardsProps) {
  const stats = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const activeTasks = tasks.filter(t => !t.completed);
    
    const overdue = activeTasks.filter(t => new Date(`${t.date}T${t.time}`) < now && t.date !== todayStr).length;
    const today = activeTasks.filter(t => isToday(parseISO(t.date))).length;
    const upcoming = activeTasks.filter(t => new Date(`${t.date}T${t.time}`) > now && !isToday(parseISO(t.date))).length;
    const totalActive = activeTasks.length;

    return { overdue, today, upcoming, totalActive };
  }, [tasks]);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard title="Всего активных задач" value={stats.totalActive} icon={<ListTodo className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
      <StatCard title="Задачи на сегодня" value={stats.today} icon={<CalendarCheck className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
      <StatCard title="Просроченные задачи" value={stats.overdue} icon={<AlertTriangle className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
      <StatCard title="Предстоящие задачи" value={stats.upcoming} icon={<CalendarClock className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
    </div>
  );
}