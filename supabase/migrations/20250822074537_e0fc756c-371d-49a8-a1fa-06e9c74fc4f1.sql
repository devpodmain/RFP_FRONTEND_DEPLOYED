-- CRITICAL SECURITY FIX: Restrict transactions table access

-- Remove the overly permissive service role policy
DROP POLICY IF EXISTS "Service role can manage all transactions" ON public.transactions;

-- Create proper restrictive service role policy
-- This policy only applies to actual service role JWT tokens, not regular users
CREATE POLICY "Service role access for transactions"
ON public.transactions
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Ensure users can only see their own transactions (policy already exists but let's be explicit)
DROP POLICY IF EXISTS "Users can view their own transactions" ON public.transactions;
CREATE POLICY "Users can view their own transactions"
ON public.transactions
FOR SELECT
USING (auth.uid() = user_id AND auth.uid() IS NOT NULL);

-- Ensure users can only insert their own transactions
DROP POLICY IF EXISTS "Users can insert their own transactions" ON public.transactions;
CREATE POLICY "Users can insert their own transactions"
ON public.transactions
FOR INSERT
WITH CHECK (auth.uid() = user_id AND auth.uid() IS NOT NULL);

-- Add update policy for users (restricted to their own data)
CREATE POLICY "Users can update their own transactions"
ON public.transactions
FOR UPDATE
USING (auth.uid() = user_id AND auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() = user_id AND auth.uid() IS NOT NULL);

-- Users should not be able to delete transactions for audit purposes
-- Only service role can delete if needed for data cleanup