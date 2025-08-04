DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'recurrence_rule') THEN
        CREATE TYPE recurrence_rule AS ENUM ('none', 'daily', 'weekly', 'monthly', 'annually', 'custom_interval', 'custom_weekly_days');
    ELSE
        -- Add new values to existing enum type if they don't exist
        ALTER TYPE recurrence_rule ADD VALUE 'custom_interval' IF NOT EXISTS;
        ALTER TYPE recurrence_rule ADD VALUE 'custom_weekly_days' IF NOT EXISTS;
        ALTER TYPE recurrence_rule ADD VALUE 'annually' IF NOT EXISTS;
    END IF;
END
$$;

-- Alter the column type to use the updated enum
ALTER TABLE reminders
ALTER COLUMN recurrence_rule TYPE recurrence_rule USING recurrence_rule::text::recurrence_rule;