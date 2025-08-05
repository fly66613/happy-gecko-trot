-- Отключаем RLS для таблицы conversations
ALTER TABLE public.conversations DISABLE ROW LEVEL SECURITY;

-- Отключаем RLS для таблицы conversation_participants
ALTER TABLE public.conversation_participants DISABLE ROW LEVEL SECURITY;

-- Включаем RLS обратно и применяем только разрешительную политику INSERT для conversations
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all inserts for debugging" ON public.conversations;
CREATE POLICY "Allow all inserts for debugging"
ON public.conversations
FOR INSERT
TO public
WITH CHECK (TRUE);

-- Включаем RLS обратно и применяем только разрешительную политику INSERT для conversation_participants
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all inserts for debugging on participants" ON public.conversation_participants;
CREATE POLICY "Allow all inserts for debugging on participants"
ON public.conversation_participants
FOR INSERT
TO public
WITH CHECK (TRUE);