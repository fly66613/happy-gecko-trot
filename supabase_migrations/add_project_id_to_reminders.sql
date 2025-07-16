ALTER TABLE public.reminders
ADD COLUMN project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL;

-- Опционально: если вы хотите, чтобы существующие задачи без проекта имели project_id = NULL
UPDATE public.reminders
SET project_id = NULL
WHERE project_id IS NOT NULL;

-- Обновление политики RLS для таблицы reminders, чтобы учесть project_id
-- Убедитесь, что у вас уже есть политики для reminders, и при необходимости обновите их.
-- Например, если у вас есть политика "Users can view their own reminders.", она должна выглядеть так:
-- CREATE POLICY "Users can view their own reminders."
--   ON public.reminders FOR SELECT
--   USING (auth.uid() = user_id);

-- Если вы хотите добавить политику для project_id, это может быть сделано так:
-- (Это пример, возможно, вам не нужно менять существующие политики, если они уже работают с user_id)
-- ALTER POLICY "Users can view their own reminders." ON public.reminders
-- USING (auth.uid() = user_id);