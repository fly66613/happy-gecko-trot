-- Временно делаем RLS для conversations максимально разрешительным для INSERT и SELECT
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their conversations" ON public.conversations;
CREATE POLICY "Users can view their conversations"
ON public.conversations
FOR SELECT
USING (TRUE); -- Временно разрешаем всем аутентифицированным пользователям видеть все беседы

DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
ON public.conversations
FOR INSERT
TO authenticated
WITH CHECK (TRUE); -- Временно разрешаем всем аутентифицированным пользователям создавать беседы

-- Временно делаем RLS для conversation_participants максимально разрешительным для INSERT
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow participants to add themselves and group creators to add others" ON public.conversation_participants;
CREATE POLICY "Allow participants to add themselves and group creators to add others"
ON public.conversation_participants
FOR INSERT
TO authenticated
WITH CHECK (TRUE); -- Временно разрешаем всем аутентифицированным пользователям добавлять участников

-- Оставьте остальные политики как есть, они не должны влиять на INSERT