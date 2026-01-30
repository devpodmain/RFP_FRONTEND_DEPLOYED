-- Fix RLS policies for admin access and add currency conversion functions

-- Update RLS policies for plan_definitions to allow service role access
DROP POLICY IF EXISTS "only devpodmain can delete plans" ON public.plan_definitions;
DROP POLICY IF EXISTS "only devpodmain can insert plans" ON public.plan_definitions;
DROP POLICY IF EXISTS "only devpodmain can update plans" ON public.plan_definitions;

-- Create more flexible policies that work with both direct access and service role
CREATE POLICY "admins can manage plans" ON public.plan_definitions
FOR ALL
USING (
  -- Allow service role (used by edge functions)
  auth.jwt() ->> 'role' = 'service_role' OR
  -- Allow specific admin user
  auth.uid() IN (
    SELECT id FROM auth.users WHERE email = 'devpodmain@gmail.com'
  )
)
WITH CHECK (
  -- Allow service role (used by edge functions)
  auth.jwt() ->> 'role' = 'service_role' OR
  -- Allow specific admin user
  auth.uid() IN (
    SELECT id FROM auth.users WHERE email = 'devpodmain@gmail.com'
  )
);

-- Create a function to convert USD cents to INR
CREATE OR REPLACE FUNCTION public.usd_cents_to_inr(usd_cents integer)
RETURNS numeric AS $$
BEGIN
  -- Convert USD cents to USD dollars first, then to INR
  -- Using approximate exchange rate of 1 USD = 83 INR
  RETURN (usd_cents::numeric / 100) * 83;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Create a function to convert INR to USD cents
CREATE OR REPLACE FUNCTION public.inr_to_usd_cents(inr_amount numeric)
RETURNS integer AS $$
BEGIN
  -- Convert INR to USD dollars, then to cents
  -- Using approximate exchange rate of 1 USD = 83 INR
  RETURN ROUND((inr_amount / 83) * 100)::integer;
END;
$$ LANGUAGE plpgsql IMMUTABLE;