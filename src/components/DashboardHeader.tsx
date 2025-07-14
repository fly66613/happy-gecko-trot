import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";

interface DashboardHeaderProps {
  onAddTask: () => void;
}

export function DashboardHeader({ onAddTask }: DashboardHeaderProps) {
  return (
    <div className="flex items-center justify-between space-y-2">
      <h2 className="text-3xl font-bold tracking-tight">Дашборд</h2>
      <div className="flex items-center space-x-2">
        <Button onClick={onAddTask}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Добавить задачу
        </Button>
      </div>
    </div>
  );
}