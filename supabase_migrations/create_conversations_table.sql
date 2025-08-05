CREATE TABLE public.conversations (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    type text NOT NULL, -- 'direct' or 'group'
    name text NULL, -- For group chats, or derived for direct
    last_message_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;