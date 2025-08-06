export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
}

export type Priority = "low" | "medium" | "high";
export type RecurrenceRule = "none" | "daily" | "weekly" | "monthly" | "annually" | "custom_interval" | "custom_weekly_days";

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  created_at: string;
}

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
  repeat_interval?: number | null; // Для 'custom_interval' (каждые X дней)
  repeat_days_of_week?: number[] | null; // Для 'custom_weekly_days' (дни недели, 0=Вс, 1=Пн...)
  repeat_month_day?: number | null; // Для 'annually' (день месяца)
  repeat_month?: number | null; // Для 'annually' (месяц, 1=Янв, 2=Фев...)
  project_id?: string | null; // Новое поле для связи с проектом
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
  dashboard_settings?: { // Обновлено для нового поля
    showStatsCards?: boolean;
    showUpcomingWeekChart?: boolean;
    showTaskCalendar?: boolean;
    showOverdueTasks?: boolean;
    showTodayTasks?: boolean;
    showTomorrowTasks?: boolean;
    showUpcomingTasks?: boolean;
    showCategoryChart?: boolean; // НОВОЕ ПОЛЕ
  } | null;
  theme_color?: string | null; // Новое поле для выбора цветовой темы
  email?: string | null; // Добавлено новое поле для email
  is_admin?: boolean | null; // НОВОЕ ПОЛЕ ДЛЯ АДМИНА
}

export interface Message {
  id: string;
  sender_id: string;
  conversation_id: string; // Добавлено
  content: string;
  created_at: string;
  deleted_by_users?: string[] | null;
  sender_profile?: Profile | null;
  file_url?: string | null; // НОВОЕ ПОЛЕ ДЛЯ ВЛОЖЕНИЙ
  file_name?: string | null; // НОВОЕ ПОЛЕ ДЛЯ ВЛОЖЕНИЙ
}

export interface Conversation {
  id: string;
  created_at: string;
  type: 'direct' | 'group';
  name: string | null;
  last_message_at: string;
  participants?: ConversationParticipant[]; // Добавлено для удобства
  unread_count?: number; // Для фронтенда
  display_name?: string; // Для фронтенда
  display_avatar_url?: string | null; // Для фронтенда
}

export interface ConversationParticipant {
  conversation_id: string;
  user_id: string;
  last_read_message_id: string | null;
  profiles?: Profile; // Для удобства, чтобы получить данные профиля участника
}

// Временный интерфейс для данных из нового представления all_auth_users
export interface AllAuthUser {
  id: string;
  email: string;
}