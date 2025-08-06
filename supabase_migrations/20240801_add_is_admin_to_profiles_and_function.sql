-- Добавляем столбец is_admin в таблицу profiles
ALTER TABLE profiles
ADD COLUMN is_admin BOOLEAN DEFAULT FALSE;

-- Создаем функцию для проверки, является ли пользователь администратором
CREATE OR REPLACE FUNCTION is_admin(user_id_param uuid)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER -- SECURITY DEFINER позволяет функции выполняться с правами владельца, чтобы она могла читать profiles
AS $$
DECLARE
    is_admin_val BOOLEAN;
BEGIN
    SELECT is_admin INTO is_admin_val
    FROM profiles
    WHERE id = user_id_param;

    RETURN COALESCE(is_admin_val, FALSE);
END;
$$;

-- Предоставляем право на выполнение функции всем пользователям
GRANT EXECUTE ON FUNCTION is_admin(uuid) TO PUBLIC;