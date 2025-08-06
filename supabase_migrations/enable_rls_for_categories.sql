-- Включаем RLS для таблицы categories
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Создаем политику для SELECT: пользователи могут видеть только свои категории
DROP POLICY IF EXISTS "Users can view their own categories." ON categories;
CREATE POLICY "Users can view their own categories."
ON categories FOR SELECT
USING (auth.uid() = user_id);

-- Создаем политику для INSERT: пользователи могут создавать свои категории
DROP POLICY IF EXISTS "Users can insert their own categories." ON categories;
CREATE POLICY "Users can insert their own categories."
ON categories FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Создаем политику для UPDATE: пользователи могут обновлять только свои категории
DROP POLICY IF EXISTS "Users can update their own categories." ON categories;
CREATE POLICY "Users can update their own categories."
ON categories FOR UPDATE
USING (auth.uid() = user_id);

-- Создаем политику для DELETE: пользователи могут удалять только свои категории
DROP POLICY IF EXISTS "Users can delete their own categories." ON categories;
CREATE POLICY "Users can delete their own categories."
ON categories FOR DELETE
USING (auth.uid() = user_id);