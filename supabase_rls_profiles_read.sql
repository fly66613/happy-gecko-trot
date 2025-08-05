-- Включаем RLS для таблицы profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Политика для profiles: разрешаем всем пользователям читать все профили
DROP POLICY IF EXISTS "Allow all authenticated users to read profiles" ON public.profiles;
CREATE POLICY "Allow all authenticated users to read profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (TRUE);