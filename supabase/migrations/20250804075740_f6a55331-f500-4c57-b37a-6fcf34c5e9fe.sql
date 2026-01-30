-- Fix security warnings for function search path
DROP FUNCTION IF EXISTS public.usd_cents_to_inr(integer);
DROP FUNCTION IF EXISTS public.inr_to_usd_cents(numeric);

-- Recreate functions with proper security definer and search path
CREATE OR REPLACE FUNCTION public.usd_cents_to_inr(usd_cents integer)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Convert USD cents to USD dollars first, then to INR
  -- Using approximate exchange rate of 1 USD = 83 INR
  RETURN (usd_cents::numeric / 100) * 83;
END;
$$;

-- Create a function to convert INR to USD cents
CREATE OR REPLACE FUNCTION public.inr_to_usd_cents(inr_amount numeric)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Convert INR to USD dollars, then to cents
  -- Using approximate exchange rate of 1 USD = 83 INR
  RETURN ROUND((inr_amount / 83) * 100)::integer;
END;
$$;

-- Fix the update_updated_at_column function with proper search path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;