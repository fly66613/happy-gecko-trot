import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/components/Auth";
import { useProfileMutations } from "@/hooks/useProfileMutations";
import { useEffect, useState } from "react";
import { Skeleton } from "../ui/skeleton";

const defaultDashboardSettings = {
  showStatsCards: true,
  showUpcomingWeekChart: true,
  showTaskCalendar: true,
  showOverdueTasks: true,
  showTodayTasks: true,
  showTomorrowTasks: true,
  showUpcomingTasks: true,
  showCategoryChart: true, // НОВОЕ ЗНАЧЕНИЕ ПО УМОЛЧАНИЮ
};

export function DashboardSettings() {
  const { profile, loading: authLoading } = useAuth();
  const { updateProfile, isUpdatingProfile } = useProfileMutations();
  const [settings, setSettings] = useState(defaultDashboardSettings);

  useEffect(() => {
    if (profile?.dashboard_settings) {
      setSettings({ ...defaultDashboardSettings, ...profile.dashboard_settings });
    } else {
      setSettings(defaultDashboardSettings);
    }
  }, [profile]);

  const handleSettingChange = (key: keyof typeof defaultDashboardSettings, checked: boolean) => {
    const newSettings = { ...settings, [key]: checked };
    setSettings(newSettings);
    updateProfile({ updates: { dashboard_settings: newSettings } });
  };

  if (authLoading) {
    return (
      <Card className="border rounded-lg p-4 bg-transparent">
        <CardHeader>
          <CardTitle>Настройки дашборда</CardTitle>
          <CardDescription>Выберите, какие секции отображать на дашборде.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border rounded-lg p-4 bg-transparent">
      <CardHeader>
        <CardTitle>Настройки дашборда</CardTitle>
        <CardDescription>Выберите, какие секции отображать на дашборде.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="showStatsCards">Карточки статистики</Label>
          <Switch
            id="showStatsCards"
            checked={settings.showStatsCards}
            onCheckedChange={(checked) => handleSettingChange("showStatsCards", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="showUpcomingWeekChart">График загрузки на неделю</Label>
          <Switch
            id="showUpcomingWeekChart"
            checked={settings.showUpcomingWeekChart}
            onCheckedChange={(checked) => handleSettingChange("showUpcomingWeekChart", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="showTaskCalendar">Календарь задач</Label>
          <Switch
            id="showTaskCalendar"
            checked={settings.showTaskCalendar}
            onCheckedChange={(checked) => handleSettingChange("showTaskCalendar", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="showCategoryChart">График задач по категориям</Label> {/* НОВЫЙ ПЕРЕКЛЮЧАТЕЛЬ */}
          <Switch
            id="showCategoryChart"
            checked={settings.showCategoryChart}
            onCheckedChange={(checked) => handleSettingChange("showCategoryChart", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="showOverdueTasks">Секция "Просроченные задачи"</Label>
          <Switch
            id="showOverdueTasks"
            checked={settings.showOverdueTasks}
            onCheckedChange={(checked) => handleSettingChange("showOverdueTasks", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="showTodayTasks">Секция "Задачи на сегодня"</Label>
          <Switch
            id="showTodayTasks"
            checked={settings.showTodayTasks}
            onCheckedChange={(checked) => handleSettingChange("showTodayTasks", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="showTomorrowTasks">Секция "Задачи на завтра"</Label>
          <Switch
            id="showTomorrowTasks"
            checked={settings.showTomorrowTasks}
            onCheckedChange={(checked) => handleSettingChange("showTomorrowTasks", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="showUpcomingTasks">Секция "Предстоящие задачи"</Label>
          <Switch
            id="showUpcomingTasks"
            checked={settings.showUpcomingTasks}
            onCheckedChange={(checked) => handleSettingChange("showUpcomingTasks", checked)}
            disabled={isUpdatingProfile}
          />
        </div>
      </CardContent>
    </Card>
  );
}