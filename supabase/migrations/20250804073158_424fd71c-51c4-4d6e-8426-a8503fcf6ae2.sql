-- Fix RLS policies for plan_definitions table
-- Drop the current overly restrictive policy
DROP POLICY IF EXISTS "only devpodmain can manage plans" ON plan_definitions;

-- Allow all authenticated users to read plans (for subscription page)
CREATE POLICY "authenticated users can view plans" 
ON plan_definitions 
FOR SELECT 
TO authenticated 
USING (true);

-- Only allow devpodmain@gmail.com to manage (insert/update/delete) plans
CREATE POLICY "only devpodmain can manage plans" 
ON plan_definitions 
FOR ALL 
TO authenticated
USING (
  auth.uid() = (
    SELECT id FROM auth.users WHERE email = 'devpodmain@gmail.com'
  )
)
WITH CHECK (
  auth.uid() = (
    SELECT id FROM auth.users WHERE email = 'devpodmain@gmail.com'
  )
);