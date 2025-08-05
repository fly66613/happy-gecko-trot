SET ROLE postgres;

-- Удаление таблицы messages, если она существует, чтобы применить изменения внешнего ключа
DROP TABLE IF EXISTS public.messages CASCADE;

-- Создание таблицы messages
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Изменено: теперь ссылается на public.profiles(id)
  sender_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Добавление индекса для ускорения запросов по created_at
CREATE INDEX IF NOT EXISTS messages_created_at_idx ON public.messages (created_at DESC);

-- Включение Row Level Security (RLS) для таблицы messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Удаление существующих политик, если они есть (для идемпотентности)
DROP POLICY IF EXISTS "Allow authenticated users to read messages" ON public.messages;
DROP POLICY IF EXISTS "Allow authenticated users to insert their own messages" ON public.messages;
DROP POLICY IF EXISTS "Allow authenticated users to update their own messages" ON public.messages;
DROP POLICY IF EXISTS "Allow authenticated users to delete their own messages" ON public.messages;

-- Политика: Разрешить всем аутентифицированным пользователям читать сообщения
CREATE POLICY "Allow authenticated users to read messages"
ON public.messages FOR SELECT
USING (auth.role() = 'authenticated');

-- Политика: Разрешить аутентифицированным пользователям вставлять свои сообщения
CREATE POLICY "Allow authenticated users to insert their own messages"
ON public.messages FOR INSERT
WITH CHECK (auth.uid() = sender_id);

-- Политика: Разрешить аутентифицированным пользователям обновлять свои сообщения
CREATE POLICY "Allow authenticated users to update their own messages"
ON public.messages FOR UPDATE
USING (auth.uid() = sender_id)
WITH CHECK (auth.uid() = sender_id);

-- Политика: Разрешить аутентифицированным пользователям удалять свои сообщения
CREATE POLICY "Allow authenticated users to delete their own messages" -- Исправлено здесь
ON public.messages FOR DELETE
USING (auth.uid() = sender_id);

-- Установка владельца таблицы
ALTER TABLE public.messages OWNER TO postgres;