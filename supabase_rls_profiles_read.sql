-- Включить RLS для таблицы profiles, если еще не включено
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Создать политику, разрешающую авторизованным пользователям читать все профили
CREATE POLICY "Allow authenticated users to read all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (true);