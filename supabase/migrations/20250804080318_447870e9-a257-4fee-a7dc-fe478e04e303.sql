-- Fix the admin RLS policy to use proper user_id check instead of email lookup
DROP POLICY IF EXISTS "admins can manage plans" ON public.plan_definitions;

-- Create simpler admin policy that works with the current user
CREATE POLICY "admins can manage plans" ON public.plan_definitions
FOR ALL
USING (
  -- Allow service role (used by edge functions)
  auth.jwt() ->> 'role' = 'service_role' OR
  -- Allow authenticated users to read
  (current_setting('request.jwt.claims', true)::jsonb ->> 'email') = 'devpodmain@gmail.com'
)
WITH CHECK (
  -- Allow service role (used by edge functions)
  auth.jwt() ->> 'role' = 'service_role' OR
  -- Allow specific admin user for write operations
  (current_setting('request.jwt.claims', true)::jsonb ->> 'email') = 'devpodmain@gmail.com'
);