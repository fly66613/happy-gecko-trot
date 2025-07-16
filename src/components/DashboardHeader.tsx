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
  selectedProject: string; // Новое свойство
  setSelectedProject: (projectId: string) => void; // Новое свойство
  sortBy: "date" | "priority" | "category" | "text";
  setSortBy: (sortBy: "date" | "priority" | "category" | "text") => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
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
  selectedProject, // Передаем selectedProject
  setSelectedProject, // Передаем setSelectedProject
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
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
          selectedProject={selectedProject} // Передаем selectedProject
          setSelectedProject={setSelectedProject} // Передаем setSelectedProject
          sortBy={sortBy}
          setSortBy={setSortBy}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          onClearFilters={onClearFilters}
        />
      </div>
    </div>
  );
}