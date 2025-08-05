ALTER TABLE public.messages
ADD COLUMN conversation_id uuid NULL;

-- Add a foreign key constraint
ALTER TABLE public.messages
ADD CONSTRAINT fk_conversation
FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;

-- Update existing messages to belong to a default 'general' conversation
-- First, create a general conversation if it doesn't exist
INSERT INTO public.conversations (id, type, name)
VALUES ('00000000-0000-0000-0000-000000000000', 'group', 'Общий чат')
ON CONFLICT (id) DO NOTHING;

-- Then, update existing messages to link to this general chat
UPDATE public.messages
SET conversation_id = '00000000-0000-0000-0000-000000000000'
WHERE conversation_id IS NULL;

-- Make conversation_id NOT NULL after updating existing rows
ALTER TABLE public.messages
ALTER COLUMN conversation_id SET NOT NULL;

-- Update RLS policy for messages to include conversation_id check
DROP POLICY IF EXISTS "Enable read access for all users" ON public.messages;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.messages;
DROP POLICY IF EXISTS "Enable delete for sender" ON public.messages;
DROP POLICY IF EXISTS "Enable update for sender" ON public.messages;

CREATE POLICY "Enable read access for conversation participants" ON public.messages FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id = messages.conversation_id AND user_id = auth.uid())
);

CREATE POLICY "Enable insert for conversation participants" ON public.messages FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id = messages.conversation_id AND user_id = auth.uid())
);

CREATE POLICY "Enable delete for sender in conversation" ON public.messages FOR DELETE USING (
    sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id = messages.conversation_id AND user_id = auth.uid())
);

CREATE POLICY "Enable update for sender in conversation" ON public.messages FOR UPDATE USING (
    sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id = messages.conversation_id AND user_id = auth.uid())
);