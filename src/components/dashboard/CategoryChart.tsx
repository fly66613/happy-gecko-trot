"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskWithDate } from "@/types";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface CategoryChartProps {
  tasks: TaskWithDate[];
  isLoading: boolean;
}

const COLORS = {
  "ВКС": "#3b82f6",
  "Сделать": "#22c55e",
  "Напомнить": "#eab308",
};

export function CategoryChart({ tasks, isLoading }: CategoryChartProps) {
  const data = useMemo(() => {
    const categoryCounts = tasks
      .filter(t => !t.completed)
      .reduce((acc, task) => {
        acc[task.category] = (acc[task.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    return Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));
  }, [tasks]);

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
                  fill="#8884d8"
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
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