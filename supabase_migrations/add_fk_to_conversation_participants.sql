-- Добавляем внешний ключ к таблице conversation_participants
ALTER TABLE public.conversation_participants
ADD CONSTRAINT fk_user_id
FOREIGN KEY (user_id)
REFERENCES public.profiles(id)
ON DELETE CASCADE;

-- Добавляем внешний ключ к таблице conversation_participants для conversation_id
ALTER TABLE public.conversation_participants
ADD CONSTRAINT fk_conversation_id
FOREIGN KEY (conversation_id)
REFERENCES public.conversations(id)
ON DELETE CASCADE;