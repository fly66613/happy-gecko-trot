ALTER TABLE public.messages
ADD COLUMN conversation_id uuid REFERENCES public.conversations(id) ON DELETE CASCADE;

-- Создаем индекс для ускорения запросов по conversation_id
CREATE INDEX IF NOT EXISTS messages_conversation_id_idx ON public.messages (conversation_id);

-- Обновляем существующие сообщения, если они есть, чтобы связать их с общим чатом
-- Предполагаем, что у вас есть "общий чат" с ID '00000000-0000-0000-0000-000000000000'
-- Если у вас нет такого чата или вы хотите другую логику, измените это.
UPDATE public.messages
SET conversation_id = '00000000-0000-0000-0000-000000000000'
WHERE conversation_id IS NULL;

-- Устанавливаем NOT NULL для колонки, если все сообщения теперь имеют conversation_id
ALTER TABLE public.messages
ALTER COLUMN conversation_id SET NOT NULL;