-- Enable RLS on conversations table
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

-- Policy for SELECT: Users can see conversations they are a participant of
DROP POLICY IF EXISTS "Users can view their conversations" ON public.conversations;
CREATE POLICY "Users can view their conversations"
ON public.conversations
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.conversation_participants
    WHERE conversation_id = conversations.id AND user_id = auth.uid()
  )
);

-- Policy for INSERT: Authenticated users can create conversations (most permissive)
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
ON public.conversations
FOR INSERT
TO authenticated
WITH CHECK (TRUE);

-- Policy for UPDATE: Only participants can update conversation name (for group chats)
DROP POLICY IF EXISTS "Participants can update group conversation name" ON public.conversations;
CREATE POLICY "Participants can update group conversation name"
ON public.conversations
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.conversation_participants
    WHERE conversation_id = conversations.id AND user_id = auth.uid()
  )
)
WITH CHECK (
  type = 'group' AND
  EXISTS (
    SELECT 1
    FROM public.conversation_participants
    WHERE conversation_id = conversations.id AND user_id = auth.uid()
  )
);

-- Policy for DELETE: Disallow direct deletion of conversations for now.
-- Leaving a conversation is handled by deleting the participant entry.
DROP POLICY IF EXISTS "No one can delete conversations directly" ON public.conversations;
CREATE POLICY "No one can delete conversations directly"
ON public.conversations
FOR DELETE
USING (FALSE);


-- Enable RLS on conversation_participants table
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

-- Policy for SELECT: Users can see their own participant entries
DROP POLICY IF EXISTS "Users can view their own conversation participants" ON public.conversation_participants;
CREATE POLICY "Users can view their own conversation participants"
ON public.conversation_participants
FOR SELECT
USING (user_id = auth.uid());

-- Policy for INSERT: Allow any authenticated user to insert into conversation_participants (most permissive)
DROP POLICY IF EXISTS "Allow participants to add themselves and group creators to add others" ON public.conversation_participants;
CREATE POLICY "Allow participants to add themselves and group creators to add others"
ON public.conversation_participants
FOR INSERT
TO authenticated
WITH CHECK (TRUE);

-- Policy for DELETE: Users can remove themselves from a conversation
DROP POLICY IF EXISTS "Users can remove themselves from conversations" ON public.conversation_participants;
CREATE POLICY "Users can remove themselves from conversations"
ON public.conversation_participants
FOR DELETE
USING (user_id = auth.uid());

-- Policy for UPDATE: Participants can update their own last_read_message_id
DROP POLICY IF EXISTS "Participants can update their last read message" ON public.conversation_participants;
CREATE POLICY "Participants can update their last read message"
ON public.conversation_participants
FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());