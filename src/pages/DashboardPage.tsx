import { useTasks } from "@/hooks/useTasks";
import { TaskItem } from "@/components/TaskItem";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { isToday, isTomorrow, parseISO, addDays, isSameDay, startOfToday } from "date-fns";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { CategoryChart } from "@/components/dashboard/CategoryChart";
import { UpcomingWeekChart } from "@/components/dashboard/UpcomingWeekChart";

const TaskSection = ({ title, tasks, isLoading }: { title: string; tasks: any[]; isLoading: boolean }) => {
  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-[5rem] w-full" />
          <Skeleton className="h-[5rem] w-full" />
        </CardContent>
      </Card>
    );
  }

  if (tasks.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {tasks.map(task => (
            <TaskItem key={task.id + task.date} task={task} variant="compact" />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

export default function DashboardPage() {
  const { tasks, isLoading } = useTasks();

  const now = new Date();
  const today = startOfToday();
  const todayStr = now.toISOString().split('T')[0];
  const dayAfterTomorrow = addDays(today, 2);

  const overdueTasks = tasks.filter(t => !t.completed && new Date(`${t.date}T${t.time}`) < now && t.date !== todayStr);
  const todayTasks = tasks.filter(t => !t.completed && isToday(parseISO(t.date)));
  const tomorrowTasks = tasks.filter(t => !t.completed && isTomorrow(parseISO(t.date)));
  const dayAfterTomorrowTasks = tasks.filter(t => !t.completed && isSameDay(parseISO(t.date), dayAfterTomorrow));
  
  const upcomingTasks = tasks.filter(t => 
    !t.completed && 
    !isToday(parseISO(t.date)) && 
    !isTomorrow(parseISO(t.date)) &&
    !isSameDay(parseISO(t.date), dayAfterTomorrow) &&
    new Date(`${t.date}T${t.time}`) > now
  );

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6">Дашборд</h1>
      <div className="space-y-6">
        <StatsCards tasks={tasks} isLoading={isLoading} />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2">
            <CategoryChart tasks={tasks} isLoading={isLoading} />
          </div>
          <div className="lg:col-span-3">
            <UpcomingWeekChart tasks={tasks} isLoading={isLoading} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <TaskSection title="На сегодня" tasks={todayTasks} isLoading={isLoading} />
          </div>
          <div className="space-y-6">
            <TaskSection title="На завтра" tasks={tomorrowTasks} isLoading={isLoading} />
          </div>
          <div className="space-y-6">
            <TaskSection title="Послезавтра" tasks={dayAfterTomorrowTasks} isLoading={isLoading} />
          </div>
          <div className="space-y-6 lg:col-span-2">
            <TaskSection title="Предстоящие" tasks={upcomingTasks} isLoading={isLoading} />
          </div>
          <div className="space-y-6">
            <TaskSection title="Просроченные" tasks={overdueTasks} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </div>
  );
}