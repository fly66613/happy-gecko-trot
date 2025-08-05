-- Включаем RLS для таблицы conversations
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

-- Политики для conversations: разрешаем все операции для всех пользователей
DROP POLICY IF EXISTS "Allow all select on conversations" ON public.conversations;
CREATE POLICY "Allow all select on conversations"
ON public.conversations
FOR SELECT
TO public
USING (TRUE);

DROP POLICY IF EXISTS "Allow all inserts on conversations" ON public.conversations;
CREATE POLICY "Allow all inserts on conversations"
ON public.conversations
FOR INSERT
TO public
WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow all updates on conversations" ON public.conversations;
CREATE POLICY "Allow all updates on conversations"
ON public.conversations
FOR UPDATE
TO public
USING (TRUE)
WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow all deletes on conversations" ON public.conversations;
CREATE POLICY "Allow all deletes on conversations"
ON public.conversations
FOR DELETE
TO public
USING (TRUE);

-- Включаем RLS для таблицы conversation_participants
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

-- Политики для conversation_participants: разрешаем все операции для всех пользователей
DROP POLICY IF EXISTS "Allow all select on participants" ON public.conversation_participants;
CREATE POLICY "Allow all select on participants"
ON public.conversation_participants
FOR SELECT
TO public
USING (TRUE);

DROP POLICY IF EXISTS "Allow all inserts on participants" ON public.conversation_participants;
CREATE POLICY "Allow all inserts on participants"
ON public.conversation_participants
FOR INSERT
TO public
WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow all updates on participants" ON public.conversation_participants;
CREATE POLICY "Allow all updates on participants"
ON public.conversation_participants
FOR UPDATE
TO public
USING (TRUE)
WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow all deletes on participants" ON public.conversation_participants;
CREATE POLICY "Allow all deletes on participants"
ON public.conversation_participants
FOR DELETE
TO public
USING (TRUE);

-- Включаем RLS для таблицы messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Политики для messages: разрешаем все операции для всех пользователей
DROP POLICY IF EXISTS "Allow all select on messages" ON public.messages;
CREATE POLICY "Allow all select on messages"
ON public.messages
FOR SELECT
TO public
USING (TRUE);

DROP POLICY IF EXISTS "Allow all inserts on messages" ON public.messages;
CREATE POLICY "Allow all inserts on messages"
ON public.messages
FOR INSERT
TO public
WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow all updates on messages" ON public.messages;
CREATE POLICY "Allow all updates on messages"
ON public.messages
FOR UPDATE
TO public
USING (TRUE)
WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow all deletes on messages" ON public.messages;
CREATE POLICY "Allow all deletes on messages"
ON public.messages
FOR DELETE
TO public
USING (TRUE);