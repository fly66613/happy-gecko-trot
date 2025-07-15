"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, CalendarCheck, CalendarClock, ListTodo, CalendarDays } from "lucide-react"; // Добавлен CalendarDays

interface StatsCardsProps {
  stats: {
    overdue: number;
    today: number;
    tomorrow: number; // Добавлено поле для задач на завтра
    upcoming: number;
    totalActive: number;
  };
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

export function StatsCards({ stats, isLoading }: StatsCardsProps) {
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
      <StatCard title="Всего активных задач" value={stats.totalActive} icon={<ListTodo className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
      <StatCard title="Задачи на сегодня" value={stats.today} icon={<CalendarCheck className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
      <StatCard title="Задачи на завтра" value={stats.tomorrow} icon={<CalendarDays className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} /> {/* Новая карточка */}
      <StatCard title="Просроченные задачи" value={stats.overdue} icon={<AlertTriangle className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
      <StatCard title="Предстоящие задачи" value={stats.upcoming} icon={<CalendarClock className="h-4 w-4 text-muted-foreground" />} isLoading={isLoading} />
    </div>
  );
}