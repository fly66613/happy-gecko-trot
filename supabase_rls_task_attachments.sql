SET ROLE postgres; -- Добавьте эту строку в начало скрипта

-- Enable RLS on the task-attachments bucket (idempotent)
alter table storage.objects enable row level security;

-- Drop existing policies if they exist to prevent errors on re-creation
drop policy if exists "Allow authenticated users to upload their own task attachments" on storage.objects;
drop policy if exists "Allow authenticated users to view their own task attachments" on storage.objects;
drop policy if exists "Allow authenticated users to update their own task attachments" on storage.objects;
drop policy if exists "Allow authenticated users to delete their own task attachments" on storage.objects;

-- Policy for authenticated users to insert their own task attachments
create policy "Allow authenticated users to upload their own task attachments"
on storage.objects for insert with check (
  bucket_id = 'task-attachments' and auth.uid() = ((storage.foldername(name))[1])::uuid
);

-- Policy for authenticated users to view their own task attachments
create policy "Allow authenticated users to view their own task attachments"
on storage.objects for select using (
  bucket_id = 'task-attachments' and auth.uid() = ((storage.foldername(name))[1])::uuid
);

-- Policy for authenticated users to update their own task attachments
create policy "Allow authenticated users to update their own task attachments"
on storage.objects for update using (
  bucket_id = 'task-attachments' and auth.uid() = ((storage.foldername(name))[1])::uuid
);

-- Policy for authenticated users to delete their own task attachments
create policy "Allow authenticated users to delete their own task attachments"
on storage.objects for delete using (
  bucket_id = 'task-attachments' and auth.uid() = ((storage.foldername(name))[1])::uuid
);