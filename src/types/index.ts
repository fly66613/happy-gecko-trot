export type Category = "ВКС" | "Сделать" | "Напомнить";
export type RecurrenceRule = "none" | "daily" | "weekly" | "monthly";
export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  user_id: string;
  created_at: string;
  text: string;
  time: string;
  completed: boolean;
  category: Category;
  priority: Priority;
  recurrence_rule: RecurrenceRule;
  start_date: string;
  recurrence_end_date?: string | null;
  completed_instances: Record<string, boolean>;
  deleted_instances: Record<string, boolean>;
  file_url?: string | null;
  file_name?: string | null;
}

export interface TaskWithDate extends Task {
  date: string;
}