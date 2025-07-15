"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories } from "@/components/CategoryProvider";
import { Priority } from "@/types";
import { ArrowDownWideNarrow, ArrowUpWideNarrow, Filter, XCircle } from "lucide-react";

interface TaskFilterBarProps {
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  selectedPriority: Priority | "all";
  setSelectedPriority: (priority: Priority | "all") => void;
  sortBy: "date" | "priority" | "category" | "text";
  setSortBy: (sortBy: "date" | "priority" | "category" | "text") => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  onClearFilters: () => void;
}

export function TaskFilterBar({
  selectedCategory,
  setSelectedCategory,
  selectedPriority,
  setSelectedPriority,
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  onClearFilters,
}: TaskFilterBarProps) {
  const { categories } = useCategories();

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
    <div className="flex flex-wrap items-center gap-3 p-4 border rounded-lg bg-background">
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