SET ROLE supabase_storage_admin;

DO $$
BEGIN
    -- Создать бакет 'chat-attachments' если он еще не существует
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('chat-attachments', 'chat-attachments', TRUE)
    ON CONFLICT (id) DO NOTHING;
END
$$;

DO $$
BEGIN
    -- Включить Row Level Security для таблицы storage.objects
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
END
$$;

DO $$
BEGIN
    -- Политика: Разрешить аутентифицированным пользователям читать вложения чата
    DROP POLICY IF EXISTS "Allow authenticated users to read chat attachments" ON storage.objects;
    CREATE POLICY "Allow authenticated users to read chat attachments"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (bucket_id = 'chat-attachments');
END
$$;

DO $$
BEGIN
    -- Политика: Разрешить аутентифицированным пользователям загружать вложения чата в свою папку
    DROP POLICY IF EXISTS "Allow authenticated users to upload chat attachments"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'chat-attachments' AND auth.uid() = ((storage.foldername(name))[1])::uuid
    );
END
$$;

DO $$
BEGIN
    -- Политика: Разрешить аутентифицированным пользователям удалять свои вложения чата
    DROP POLICY IF EXISTS "Allow authenticated users to delete their own chat attachments"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'chat-attachments' AND auth.uid() = ((storage.foldername(name))[1])::uuid
    );
END
$$;

RESET ROLE;