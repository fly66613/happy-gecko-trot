-- Временно разрешить всем авторизованным пользователям читать все сообщения
    create policy "Allow authenticated users to read all messages"
    on messages for select
    to authenticated
    using (true);