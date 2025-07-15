import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/Auth";
import { useProfileMutations } from "@/hooks/useProfileMutations";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "../ui/skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";

// Определение доступных цветовых тем (оставлено для контекста, но не используется в упрощенном компоненте)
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
  // Временно убираем всю логику и возвращаем простой элемент
  return (
    <Card>
      <CardHeader>
        <CardTitle>Внешний вид (Тест)</CardTitle>
        <CardDescription>Это тестовый компонент.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Если вы видите этот текст, компонент загрузился.</p>
      </CardContent>
    </Card>
  );
}