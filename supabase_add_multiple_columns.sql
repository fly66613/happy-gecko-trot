ALTER TABLE reminders
        ADD COLUMN IF NOT EXISTS recurrence_rule TEXT,
        ADD COLUMN IF NOT EXISTS recurrence_end_date DATE,
        ADD COLUMN IF NOT EXISTS completed_instances JSONB DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS deleted_instances JSONB DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS repeat_interval INT4,
        ADD COLUMN IF NOT EXISTS repeat_days_of_week INT4[],
        ADD COLUMN IF NOT EXISTS repeat_month_day INT4,
        ADD COLUMN IF NOT EXISTS repeat_month INT4;