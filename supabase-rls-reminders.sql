-- 1. Включаем Row Level Security для таблицы reminders
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- 2. Политика для ЧТЕНИЯ (SELECT)
-- Позволяет пользователям видеть только свои задачи.
CREATE POLICY "Users can view their own tasks."
ON public.reminders
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 3. Политика для СОЗДАНИЯ (INSERT)
-- Позволяет пользователям создавать задачи для самих себя.
CREATE POLICY "Users can create their own tasks."
ON public.reminders
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 4. Политика для ОБНОВЛЕНИЯ (UPDATE)
-- Позволяет пользователям обновлять только свои задачи.
CREATE POLICY "Users can update their own tasks."
ON public.reminders
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 5. Политика для УДАЛЕНИЯ (DELETE)
-- Позволяет пользователям удалять только свои задачи.
CREATE POLICY "Users can delete their own tasks."
ON public.reminders
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);