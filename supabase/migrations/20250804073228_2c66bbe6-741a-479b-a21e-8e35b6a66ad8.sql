-- Fix conflicting RLS policies on plan_definitions
-- Drop the conflicting policy first
DROP POLICY IF EXISTS "only devpodmain can manage plans" ON plan_definitions;

-- Create separate policies for different operations
-- Admin can insert new plans
CREATE POLICY "only devpodmain can insert plans" 
ON plan_definitions 
FOR INSERT 
TO authenticated
WITH CHECK (
  auth.uid() = (
    SELECT id FROM auth.users WHERE email = 'devpodmain@gmail.com'
  )
);

-- Admin can update plans
CREATE POLICY "only devpodmain can update plans" 
ON plan_definitions 
FOR UPDATE 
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

-- Admin can delete plans
CREATE POLICY "only devpodmain can delete plans" 
ON plan_definitions 
FOR DELETE 
TO authenticated
USING (
  auth.uid() = (
    SELECT id FROM auth.users WHERE email = 'devpodmain@gmail.com'
  )
);