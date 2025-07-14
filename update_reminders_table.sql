-- Добавляем каждую колонку индивидуально с проверкой "IF NOT EXISTS".
-- Это гарантирует, что скрипт можно безопасно запускать повторно,
-- даже если некоторые колонки уже существуют.

ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS text text;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS time time;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS completed boolean DEFAULT false;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS priority text;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS recurrence_rule text;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS recurrence_end_date date;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS completed_instances jsonb DEFAULT '{}'::jsonb;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS deleted_instances jsonb DEFAULT '{}'::jsonb;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS file_url text;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS file_name text;