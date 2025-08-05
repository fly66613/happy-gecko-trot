-- Включаем RLS для таблицы conversations и добавляем разрешительную политику INSERT
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all inserts for debugging" ON public.conversations;
CREATE POLICY "Allow all inserts for debugging"
ON public.conversations
FOR INSERT
TO public
WITH CHECK (TRUE);

-- Включаем RLS для таблицы conversation_participants и добавляем разрешительную политику INSERT
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all inserts for debugging on participants" ON public.conversation_participants;
CREATE POLICY "Allow all inserts for debugging on participants"
ON public.conversation_participants
FOR INSERT
TO public
WITH CHECK (TRUE);

-- Включаем RLS для таблицы messages и добавляем разрешительную политику INSERT
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all inserts for debugging on messages" ON public.messages;
CREATE POLICY "Allow all inserts for debugging on messages"
ON public.messages
FOR INSERT
TO public
WITH CHECK (TRUE);