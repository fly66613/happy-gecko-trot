"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskWithDate } from "@/types";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useCategories } from "../CategoryProvider";

interface CategoryChartProps {
  tasks: TaskWithDate[];
  isLoading: boolean;
}

export function CategoryChart({ tasks, isLoading: isLoadingTasks }: CategoryChartProps) {
  const { categories, isLoading: isLoadingCategories } = useCategories();

  const isLoading = isLoadingTasks || isLoadingCategories;

  const { data, colorMap } = useMemo(() => {
    const categoryCounts = tasks
      .filter(t => !t.completed)
      .reduce((acc, task) => {
        acc[task.category] = (acc[task.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    const chartData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));
    
    const map: Record<string, string> = {};
    categories.forEach(c => {
        map[c.name] = c.color;
    });

    return { data: chartData, colorMap: map };
  }, [tasks, categories]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Задачи по категориям</CardTitle></CardHeader>
        <CardContent className="flex justify-center items-center h-[250px]">
          <Skeleton className="h-48 w-48 rounded-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Задачи по категориям</CardTitle>
      </CardHeader>
      <CardContent>
        {data.length > 0 ? (
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  innerRadius={60} // Делаем кольцевую диаграмму
                  fill="#8884d8"
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colorMap[entry.name] || '#cccccc'} />
                  ))}
                </Pie>
                <Tooltip
                  cursor={{ fill: "transparent" }}
                  contentStyle={{
                    background: "hsl(var(--background))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)",
                  }}
                />
                <Legend
                  layout="horizontal" // Горизонтальное расположение
                  align="center"      // Выравнивание по центру
                  verticalAlign="bottom" // Размещение внизу
                  wrapperStyle={{ paddingTop: '20px' }} // Добавляем отступ сверху
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex justify-center items-center h-[250px]">
            <p className="text-muted-foreground">Нет активных задач для отображения.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}