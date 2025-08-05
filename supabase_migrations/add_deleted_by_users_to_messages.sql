ALTER TABLE messages
ADD COLUMN deleted_by_users uuid[] DEFAULT '{}'::uuid[];

-- Drop existing update policy to replace it with a more granular one
DROP POLICY IF EXISTS "Enable update for users based on sender_id" ON "public"."messages";

-- New policy: Allow sender to update all fields.
CREATE POLICY "Allow sender to update all fields"
ON public.messages
FOR UPDATE
TO authenticated
USING (auth.uid() = sender_id);

-- New policy: Allow authenticated users to mark messages as deleted for themselves
-- This policy allows any authenticated user to update the 'deleted_by_users' column
-- as long as they are adding their own UID to the array and not changing other fields.
CREATE POLICY "Allow authenticated users to mark messages as deleted for themselves"
ON public.messages
FOR UPDATE
TO authenticated
USING (true) -- This policy applies to all messages
WITH CHECK (
  -- Ensure that only the 'deleted_by_users' column is being modified by a non-sender,
  -- and that the current user's ID is being added to the array.
  (OLD.deleted_by_users IS DISTINCT FROM NEW.deleted_by_users AND NEW.content = OLD.content AND NEW.sender_id = OLD.sender_id)
  AND (auth.uid() = ANY(NEW.deleted_by_users))
);