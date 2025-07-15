-- Создание таблицы profiles
CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  full_name text,
  position text,
  phone text,
  updated_at timestamp with time zone DEFAULT now()
);

-- Включение Row Level Security (RLS) для таблицы profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Создание политики для SELECT (пользователи могут читать только свой профиль)
CREATE POLICY "Users can view their own profile."
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Создание политики для INSERT (пользователи могут создавать свой профиль)
CREATE POLICY "Users can create their own profile."
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Создание политики для UPDATE (пользователи могут обновлять свой профиль)
CREATE POLICY "Users can update their own profile."
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Создание функции для автоматического создания профиля при регистрации нового пользователя
CREATE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Создание триггера, который вызывает функцию handle_new_user после вставки в auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Установка прав доступа для новой функции
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin;