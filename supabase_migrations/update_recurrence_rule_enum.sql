DO $$
BEGIN
    -- Проверяем, существует ли тип 'recurrence_rule'
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'recurrence_rule') THEN
        -- Если нет, создаем его со всеми значениями
        CREATE TYPE recurrence_rule AS ENUM ('none', 'daily', 'weekly', 'monthly', 'annually', 'custom_interval', 'custom_weekly_days');
    ELSE
        -- Если существует, добавляем новые значения, если их нет
        IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'recurrence_rule') AND enumlabel = 'custom_interval') THEN
            ALTER TYPE recurrence_rule ADD VALUE 'custom_interval';
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'recurrence_rule') AND enumlabel = 'custom_weekly_days') THEN
            ALTER TYPE recurrence_rule ADD VALUE 'custom_weekly_days';
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'recurrence_rule') AND enumlabel = 'annually') THEN
            ALTER TYPE recurrence_rule ADD VALUE 'annually';
        END IF;
    END IF;
END
$$;

-- Изменяем тип столбца на обновленный ENUM
ALTER TABLE reminders
ALTER COLUMN recurrence_rule TYPE recurrence_rule USING recurrence_rule::text::recurrence_rule;