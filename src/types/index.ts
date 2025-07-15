export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
}

export type Priority = "low" | "medium" | "high";
export type RecurrenceRule = "none" | "daily" | "weekly" | "monthly";

export interface Task {
  id: string;
  user_id: string;
  created_at: string;
  text: string;
  time: string;
  completed: boolean;
  category: string; // Теперь это название категории
  priority: Priority;
  recurrence_rule: RecurrenceRule;
  start_date: string;
  recurrence_end_date?: string | null;
  completed_instances: Record<string, boolean>;
  deleted_instances: Record<string, boolean>;
  file_url?: string | null;
  file_name?: string | null;
  notes?: string | null; // Добавлено новое поле для заметок
}

export interface TaskWithDate extends Task {
  date: string;
}

export interface Profile {
  id: string;
  first_name: string | null; // Новое поле
  last_name: string | null;  // Новое поле
  patronymic: string | null; // Новое поле
  position: string | null;
  phone: string | null;
  avatar_url: string | null; // Добавлено новое поле для URL аватара
  dashboard_settings?: Record<string, boolean> | null; // Новое поле для настроек дашборда
  theme_color?: string | null; // Новое поле для выбора цветовой темы
}