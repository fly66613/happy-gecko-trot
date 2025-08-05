CREATE TABLE public.conversation_participants (
    conversation_id uuid REFERENCES public.conversations(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    last_read_message_id uuid REFERENCES public.messages(id) ON DELETE SET NULL, -- Optional: for tracking unread messages
    PRIMARY KEY (conversation_id, user_id)
);

ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for participants" ON public.conversation_participants FOR SELECT USING (
    user_id = auth.uid()
);

CREATE POLICY "Enable insert for authenticated users" ON public.conversation_participants FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable delete for participants" ON public.conversation_participants FOR DELETE USING (
    user_id = auth.uid()
);