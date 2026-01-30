-- Fix admin access by checking the current user session
-- First, let's see what user is trying to update plans
SELECT 
  auth.uid() as current_user_id,
  (SELECT email FROM auth.users WHERE id = auth.uid()) as current_email;

-- Check if the RLS policies are working correctly
SELECT 
  schemaname, 
  tablename, 
  policyname, 
  cmd, 
  permissive, 
  roles, 
  qual, 
  with_check
FROM pg_policies 
WHERE tablename = 'plan_definitions';