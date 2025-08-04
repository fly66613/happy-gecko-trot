"use client";

import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { TaskFilterBar } from "@/components/TaskFilterBar";
import { Priority } from "@/types";

interface DashboardHeaderProps {
  onAddTask: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  selectedPriority: Priority | "all";
  setSelectedPriority: (priority: Priority | "all") => void;
  selectedProject: string;
  setSelectedProject: (projectId: string) => void;
  sortBy: "date" | "priority" | "category" | "text";
  setSortBy: (sortBy: "date" | "priority" | "category" | "text") => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  showCompletedTasks: boolean; // Новое свойство
  setShowCompletedTasks: (show: boolean) => void; // Новое свойство
  onClearFilters: () => void;
}

export function DashboardHeader({
  onAddTask,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedPriority,
  setSelectedPriority,
  selectedProject,
  setSelectedProject,
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  showCompletedTasks, // Принимаем новое свойство
  setShowCompletedTasks, // Принимаем сеттер
  onClearFilters,
}: DashboardHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0 sm:space-x-4">
      <div className="flex items-center space-x-2">
        <Button onClick={onAddTask}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Добавить задачу
        </Button>
      </div>
      <div className="flex-1 flex flex-wrap items-center justify-end gap-3">
        <TaskFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedPriority={selectedPriority}
          setSelectedPriority={setSelectedPriority}
          selectedProject={selectedProject}
          setSelectedProject={setSelectedProject}
          sortBy={sortBy}
          setSortBy={setSortBy}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          showCompletedTasks={showCompletedTasks} // Передаем новое свойство
          setShowCompletedTasks={setShowCompletedTasks} // Передаем сеттер
          onClearFilters={onClearFilters}
        />
      </div>
    </div>
  );
}