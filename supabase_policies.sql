-- === Политики для таблицы "reminders" ===

-- Включаем защиту на уровне строк для таблицы (если еще не включена)
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- --- Политика для ЧТЕНИЯ (SELECT) ---
DROP POLICY IF EXISTS "Public reminders are viewable by everyone" ON public.reminders;
CREATE POLICY "Public reminders are viewable by everyone"
ON public.reminders FOR SELECT
USING (true);

-- --- Политика для ДОБАВЛЕНИЯ (INSERT) ---
DROP POLICY IF EXISTS "Anyone can insert new reminders" ON public.reminders;
CREATE POLICY "Anyone can insert new reminders"
ON public.reminders FOR INSERT
WITH CHECK (true);

-- --- Политика для ОБНОВЛЕНИЯ (UPDATE) ---
DROP POLICY IF EXISTS "Anyone can update reminders" ON public.reminders;
CREATE POLICY "Anyone can update reminders"
ON public.reminders FOR UPDATE
USING (true)
WITH CHECK (true);

-- --- Политика для УДАЛЕНИЯ (DELETE) ---
DROP POLICY IF EXISTS "Anyone can delete reminders" ON public.reminders;
CREATE POLICY "Anyone can delete reminders"
ON public.reminders FOR DELETE
USING (true);


-- === Политики для хранилища (Storage) "task-attachments" ===

-- --- Политика для ЧТЕНИЯ файлов (SELECT) ---
DROP POLICY IF EXISTS "Public read access for attachments" ON storage.objects;
CREATE POLICY "Public read access for attachments"
ON storage.objects FOR SELECT
USING ( bucket_id = 'task-attachments' );

-- --- Политика для ЗАГРУЗКИ файлов (INSERT) ---
DROP POLICY IF EXISTS "Allow uploads for attachments" ON storage.objects;
CREATE POLICY "Allow uploads for attachments"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'task-attachments' );