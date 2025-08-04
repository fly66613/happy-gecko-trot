"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories } from "@/components/CategoryProvider";
import { useProjects } from "@/components/ProjectProvider";
import { Priority } from "@/types";
import { ArrowDownWideNarrow, ArrowUpWideNarrow, Filter, Search, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox"; // Импорт Checkbox
import { Label } from "@/components/ui/label"; // Импорт Label

interface TaskFilterBarProps {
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

export function TaskFilterBar({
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
}: TaskFilterBarProps) {
  const { categories } = useCategories();
  const { projects } = useProjects();

  const priorityOptions = [
    { value: "all", label: "Все приоритеты" },
    { value: "low", label: "Низкий" },
    { value: "medium", label: "Средний" },
    { value: "high", label: "Высокий" },
  ];

  const sortOptions = [
    { value: "date", label: "По дате и времени" },
    { value: "priority", label: "По приоритету" },
    { value: "category", label: "По категории" },
    { value: "text", label: "По названию" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3 py-2 rounded-lg">
      <div className="relative flex-1 min-w-[180px] max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Поиск задач..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
        {searchQuery && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
            onClick={() => setSearchQuery("")}
          >
            <XCircle className="h-4 w-4" />
            <span className="sr-only">Очистить поиск</span>
          </Button>
        )}
      </div>

      <Filter className="h-5 w-5 text-muted-foreground" />
      <span className="font-medium text-sm text-muted-foreground">Фильтры:</span>

      <Select value={selectedCategory} onValueChange={setSelectedCategory}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Категория" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Все категории</SelectItem>
          {categories.map((cat) => (
            <SelectItem key={cat.id} value={cat.name}>
              {cat.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedPriority} onValueChange={setSelectedPriority}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Приоритет" />
        </SelectTrigger>
        <SelectContent>
          {priorityOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedProject} onValueChange={setSelectedProject}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Проект" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Все проекты</SelectItem>
          <SelectItem value="no-project">Без проекта</SelectItem>
          {projects.map((project) => (
            <SelectItem key={project.id} value={project.id}>
              {project.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Новый чекбокс для отображения выполненных задач */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="show-completed"
          checked={showCompletedTasks}
          onCheckedChange={(checked) => setShowCompletedTasks(checked as boolean)}
        />
        <Label htmlFor="show-completed" className="text-sm font-medium leading-none">
          Показать выполненные
        </Label>
      </div>

      <span className="font-medium text-sm text-muted-foreground ml-auto">Сортировка:</span>
      <Select value={sortBy} onValueChange={setSortBy}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Сортировать по" />
        </SelectTrigger>
        <SelectContent>
          {sortOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant="outline"
        size="icon"
        onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
      >
        {sortOrder === "asc" ? (
          <ArrowUpWideNarrow className="h-4 w-4" />
        ) : (
          <ArrowDownWideNarrow className="h-4 w-4" />
        )}
      </Button>

      <Button variant="ghost" size="icon" onClick={onClearFilters} className="ml-2">
        <XCircle className="h-5 w-5" />
        <span className="sr-only">Очистить фильтры</span>
      </Button>
    </div>
  );
}