-- Run this in Supabase SQL Editor to fix the signup 500 error.
-- The trigger was causing the auth signup transaction to fail.
-- Profile creation is already handled in the signup page via upsert.

-- Drop the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop the function (optional, but cleans up)
DROP FUNCTION IF EXISTS handle_new_user();
