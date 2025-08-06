import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { showError } from "@/utils/toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Database, Users, ListTodo, FolderOpen, MessageSquare, Settings } from "lucide-react";

interface TableStats {
  name: string;
  count: number | null;
  icon: React.ReactNode;
}

export function DatabaseStats() {
  const { data: stats, isLoading, error } = useQuery<TableStats[]>({
    queryKey: ["databaseStats"],
    queryFn: async () => {
      const tables = [
        { name: 'profiles', icon: <Users className="h-4 w-4 text-muted-foreground" /> },
        { name: 'categories', icon: <Settings className="h-4 w-4 text-muted-foreground" /> },
        { name: 'reminders', icon: <ListTodo className="h-4 w-4 text-muted-foreground" /> },
        { name: 'projects', icon: <FolderOpen className="h-4 w-4 text-muted-foreground" /> },
        { name: 'conversations', icon: <MessageSquare className="h-4 w-4 text-muted-foreground" /> },
        { name: 'messages', icon: <MessageSquare className="h-4 w-4 text-muted-foreground" /> },
        { name: 'conversation_participants', icon: <Users className="h-4 w-4 text-muted-foreground" /> },
      ];

      const results: TableStats[] = [];
      for (const table of tables) {
        try {
          const { count, error } = await supabase.from(table.name).select('*', { count: 'exact', head: true });
          if (error) throw error;
          results.push({ name: table.name, count, icon: table.icon });
        } catch (err: any) {
          console.error(`Error fetching count for table ${table.name}:`, err);
          results.push({ name: table.name, count: null, icon: table.icon });
        }
      }
      return results;
    },
    staleTime: 1000 * 60, // Cache for 1 minute
  });

  if (isLoading) {
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Статистика базы данных</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    showError(`Не удалось загрузить статистику базы данных: ${error.message}`);
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Статистика базы данных</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-500">Ошибка: {error.message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-transparent shadow-none">
      <CardHeader>
        <CardTitle>Статистика базы данных</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Таблица</TableHead>
              <TableHead className="text-right">Количество записей</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats?.map((stat) => (
              <TableRow key={stat.name}>
                <TableCell className="font-medium flex items-center gap-2">
                  {stat.icon} {stat.name}
                </TableCell>
                <TableCell className="text-right">
                  {stat.count !== null ? stat.count : <span className="text-muted-foreground">Ошибка</span>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}