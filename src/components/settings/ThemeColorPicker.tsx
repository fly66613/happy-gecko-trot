import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/Auth";
import { useProfileMutations } from "@/hooks/useProfileMutations";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "../ui/skeleton";

// Определение доступных цветовых тем
const themes = [
  {
    name: "blue",
    label: "Синий",
    light: { primary: "222.2 47.4% 11.2%", foreground: "210 40% 98%" },
    dark: { primary: "210 40% 98%", foreground: "222.2 47.4% 11.2%" },
  },
  {
    name: "green",
    label: "Зеленый",
    light: { primary: "142.1 76.3% 36.8%", foreground: "355.7 100% 97.3%" },
    dark: { primary: "142.1 76.3% 36.8%", foreground: "355.7 100% 97.3%" },
  },
  {
    name: "purple",
    label: "Фиолетовый",
    light: { primary: "270 70% 40%", foreground: "0 0% 100%" },
    dark: { primary: "270 70% 60%", foreground: "0 0% 100%" },
  },
  {
    name: "orange",
    label: "Оранжевый",
    light: { primary: "30 80% 50%", foreground: "0 0% 100%" },
    dark: { primary: "30 80% 60%", foreground: "0 0% 100%" },
  },
  {
    name: "red",
    label: "Красный",
    light: { primary: "0 84.2% 60.2%", foreground: "210 40% 98%" },
    dark: { primary: "0 62.8% 30.6%", foreground: "210 40% 98%" },
  },
];

export function ThemeColorPicker() {
  const { profile, loading: authLoading } = useAuth();
  const { updateProfile, isUpdatingProfile } = useProfileMutations();

  const currentThemeColor = profile?.theme_color || "blue"; // По умолчанию синий

  const handleThemeChange = (themeName: string) => {
    updateProfile({ updates: { theme_color: themeName } });
  };

  if (authLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Цвет акцента</CardTitle>
          <CardDescription>Выберите цвет акцента для приложения.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 pt-6">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Цвет акцента</CardTitle>
        <CardDescription>Выберите цвет акцента для приложения.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2 pt-6">
        {themes.map((theme) => (
          <Button
            key={theme.name}
            variant="outline"
            size="icon"
            className={cn(
              "h-8 w-8 rounded-full border-2",
              currentThemeColor === theme.name && "border-primary"
            )}
            style={{ backgroundColor: `hsl(${theme.light.primary.split(' ')[0]} 50% 50%)` }} // Используем только оттенок для отображения
            onClick={() => handleThemeChange(theme.name)}
            disabled={isUpdatingProfile}
          >
            {currentThemeColor === theme.name && (
              <Check className="h-4 w-4 text-white" />
            )}
            <span className="sr-only">{theme.label}</span>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}