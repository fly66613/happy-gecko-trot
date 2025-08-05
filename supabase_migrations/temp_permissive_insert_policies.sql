-- Временно делаем INSERT на conversations полностью разрешительным для отладки
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Allow all inserts for debugging" ON public.conversations;
CREATE POLICY "Allow all inserts for debugging"
ON public.conversations
FOR INSERT
TO public
WITH CHECK (TRUE);

-- Временно делаем INSERT на conversation_participants полностью разрешительным для отладки
DROP POLICY IF EXISTS "Allow participants to add themselves and group creators to add others" ON public.conversation_participants;
DROP POLICY IF EXISTS "Allow all inserts for debugging on participants" ON public.conversation_participants;
CREATE POLICY "Allow all inserts for debugging on participants"
ON public.conversation_participants
FOR INSERT
TO public
WITH CHECK (TRUE);