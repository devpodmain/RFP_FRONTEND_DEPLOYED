-- CRITICAL SECURITY FIX: Restrict subscriptions table access

-- Remove the overly permissive service role policy that exposes all subscription data
DROP POLICY IF EXISTS "Service role can manage all subscriptions" ON public.subscriptions;

-- Create proper restrictive service role policy
-- This policy only applies to actual service role JWT tokens (webhooks, admin functions)
CREATE POLICY "Service role access for subscriptions"
ON public.subscriptions
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Ensure users can only see their own subscriptions (reinforce existing policy)
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can view their own subscriptions"
ON public.subscriptions
FOR SELECT
USING (auth.uid() = user_id AND auth.uid() IS NOT NULL);

-- Ensure users can only insert their own subscriptions  
DROP POLICY IF EXISTS "Users can insert their own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can insert their own subscriptions"
ON public.subscriptions
FOR INSERT
WITH CHECK (auth.uid() = user_id AND auth.uid() IS NOT NULL);

-- Ensure users can only update their own subscriptions
DROP POLICY IF EXISTS "Users can update their own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can update their own subscriptions"
ON public.subscriptions
FOR UPDATE
USING (auth.uid() = user_id AND auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() = user_id AND auth.uid() IS NOT NULL);

-- Add delete policy for users (they should be able to cancel their own subscriptions)
CREATE POLICY "Users can delete their own subscriptions"
ON public.subscriptions
FOR DELETE
USING (auth.uid() = user_id AND auth.uid() IS NOT NULL);