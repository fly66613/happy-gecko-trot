-- Политики для хранилища 'task-attachments'

-- 1. Политика для ЧТЕНИЯ (SELECT)
-- Позволяет пользователям видеть только свои файлы.
CREATE POLICY "Users can view their own attachments."
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'task-attachments' AND (storage.foldername(name))[1] = auth.uid()::text);

-- 2. Политика для СОЗДАНИЯ (INSERT)
-- Позволяет пользователям загружать файлы только в свою папку.
CREATE POLICY "Users can upload attachments to their own folder."
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'task-attachments' AND (storage.foldername(name))[1] = auth.uid()::text);

-- 3. Политика для ОБНОВЛЕНИЯ (UPDATE)
-- Позволяет пользователям обновлять только свои файлы.
CREATE POLICY "Users can update their own attachments."
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'task-attachments' AND (storage.foldername(name))[1] = auth.uid()::text);

-- 4. Политика для УДАЛЕНИЯ (DELETE)
-- Позволяет пользователям удалять только свои файлы.
CREATE POLICY "Users can delete their own attachments."
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'task-attachments' AND (storage.foldername(name))[1] = auth.uid()::text);