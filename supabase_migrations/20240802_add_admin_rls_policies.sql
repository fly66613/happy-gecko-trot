-- Политика RLS для таблицы profiles: администраторы могут управлять всеми профилями
DROP POLICY IF EXISTS "Admins can manage all profiles." ON profiles;
CREATE POLICY "Admins can manage all profiles."
ON profiles FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

-- Политика RLS для таблицы categories: администраторы могут управлять всеми категориями
DROP POLICY IF EXISTS "Admins can manage all categories." ON categories;
CREATE POLICY "Admins can manage all categories."
ON categories FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

-- Политика RLS для таблицы reminders: администраторы могут управлять всеми задачами
DROP POLICY IF EXISTS "Admins can manage all reminders." ON reminders;
CREATE POLICY "Admins can manage all reminders."
ON reminders FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

-- Политика RLS для таблицы projects: администраторы могут управлять всеми проектами
DROP POLICY IF EXISTS "Admins can manage all projects." ON projects;
CREATE POLICY "Admins can manage all projects."
ON projects FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

-- Политика RLS для таблицы conversations: администраторы могут управлять всеми беседами
DROP POLICY IF EXISTS "Admins can manage all conversations." ON conversations;
CREATE POLICY "Admins can manage all conversations."
ON conversations FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

-- Политика RLS для таблицы conversation_participants: администраторы могут управлять всеми участниками бесед
DROP POLICY IF EXISTS "Admins can manage all conversation participants." ON conversation_participants;
CREATE POLICY "Admins can manage all conversation participants."
ON conversation_participants FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

-- Политика RLS для таблицы messages: администраторы могут управлять всеми сообщениями
DROP POLICY IF EXISTS "Admins can manage all messages." ON messages;
CREATE POLICY "Admins can manage all messages."
ON messages FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));