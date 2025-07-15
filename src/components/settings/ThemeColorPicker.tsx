import React from "react";
// Временно удаляем импорты Card, CardContent, CardDescription, CardHeader, CardTitle
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/Auth";
import { useProfileMutations } from "@/hooks/useProfileMutations";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "../ui/skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";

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
  {
    name: "yellow",
    label: "Желтый",
    light: { primary: "42 94% 48%", foreground: "222.2 47.4% 11.2%" },
    dark: { primary: "42 94% 60%", foreground: "222.2 47.4% 11.2%" },
  },
  {
    name: "cyan",
    label: "Голубой",
    light: { primary: "188 92% 43%", foreground: "0 0% 100%" },
    dark: { primary: "188 92% 60%", foreground: "222.2 47.4% 11.2%" },
  },
  {
    name: "gray",
    label: "Серый",
    light: { primary: "217 9% 46%", foreground: "0 0% 100%" },
    dark: { primary: "217 9% 60%", foreground: "210 40% 98%" },
  },
  {
    name: "pink",
    label: "Розовый",
    light: { primary: "329 82% 60%", foreground: "0 0% 100%" },
    dark: { primary: "329 82% 70%", foreground: "222.2 47.4% 11.2%" },
  },
  {
    name: "emerald",
    label: "Изумрудный",
    light: { primary: "158 82% 39%", foreground: "0 0% 100%" },
    dark: { primary: "158 82% 55%", foreground: "222.2 47.4% 11.2%" },
  },
  {
    name: "indigo",
    label: "Индиго",
    light: { primary: "239 82% 66%", foreground: "0 0% 100%" },
    dark: { primary: "239 82% 75%", foreground: "222.2 47.4% 11.2%" },
  },
  {
    name: "sky-blue",
    label: "Небесно-голубой",
    light: { primary: "203 92% 48%", foreground: "0 0% 100%" },
    dark: { primary: "203 92% 60%", foreground: "222.2 47.4% 11.2%" },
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
      <div className="border rounded-lg p-4"> {/* Заменено на div */}
        <div className="pb-2"> {/* Заменено на div */}
          <h2 className="text-lg font-semibold">Внешний вид</h2> {/* Заменено на h2 */}
          <p className="text-sm text-muted-foreground">Настройте внешний вид приложения.</p> {/* Заменено на p */}
        </div>
        <div className="space-y-4 pt-6"> {/* Заменено на div */}
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-4"> {/* Заменено на div */}
      <div className="pb-2"> {/* Заменено на div */}
        <h2 className="text-lg font-semibold">Внешний вид</h2> {/* Заменено на h2 */}
        <p className="text-sm text-muted-foreground">Настройте тему и цвет акцента приложения.</p> {/* Заменено на p */}
      </div>
      <div className="space-y-4 pt-6"> {/* Заменено на div */}
        <div className="flex items-center gap-4">
          <span className="font-medium">Тема приложения</span>
          <ThemeToggle />
        </div>
        <div className="space-y-2">
          <p className="font-medium">Цвет акцента</p>
          <div className="flex flex-wrap gap-2">
            {themes.map((theme) => (
              <Button
                key={theme.name}
                variant="outline"
                size="icon"
                className={cn(
                  "h-8 w-8 rounded-full border-2",
                  currentThemeColor === theme.name && "border-primary"
                )}
                style={{ backgroundColor: `hsl(${theme.light.primary.split(' ')[0]} 50% 50%)` }}
                onClick={() => handleThemeChange(theme.name)}
                disabled={isUpdatingProfile}
              >
                {currentThemeColor === theme.name && (
                  <Check className="h-4 w-4 text-white" />
                )}
                <span className="sr-only">{theme.label}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}