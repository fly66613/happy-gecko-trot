-- This migration updates the 'all_auth_users' view to include 'created_at' and 'last_sign_in_at' columns from auth.users.

CREATE OR REPLACE VIEW public.all_auth_users AS
SELECT
  u.id,
  u.email,
  u.created_at,
  u.last_sign_in_at
FROM
  auth.users u;