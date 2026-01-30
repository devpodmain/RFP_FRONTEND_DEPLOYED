-- Update Trial plan definition to be one-time use only (1 RFP total, not daily)
UPDATE public.plan_definitions 
SET 
  rfp_daily_limit = NULL,
  description = '1 RFP total for trial period - Experience our AI-powered RFP automation'
WHERE plan_name = 'Trial';

-- Add a function to check if a subscription is expired
CREATE OR REPLACE FUNCTION public.is_subscription_expired(subscription_end_date TIMESTAMPTZ)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
BEGIN
  -- Return true if end_date is in the past
  RETURN subscription_end_date < NOW();
END;
$$;

-- Add a function to get active subscription for a user
CREATE OR REPLACE FUNCTION public.get_user_active_subscription(user_id UUID)
RETURNS TABLE (
  id UUID,
  plan_name TEXT,
  rfp_limit INTEGER,
  rfp_used_today INTEGER,
  status TEXT,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_expired BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.plan_name,
    s.rfp_limit,
    s.rfp_used_today,
    CASE 
      WHEN s.end_date IS NOT NULL AND s.end_date < NOW() THEN 'expired'
      ELSE s.status
    END as status,
    s.start_date,
    s.end_date,
    CASE 
      WHEN s.end_date IS NOT NULL AND s.end_date < NOW() THEN TRUE
      ELSE FALSE
    END as is_expired
  FROM public.subscriptions s
  WHERE s.user_id = get_user_active_subscription.user_id
    AND s.status IN ('active', 'expired')
  ORDER BY s.created_at DESC
  LIMIT 1;
END;
$$;

-- Update expired subscriptions to have status 'expired' 
UPDATE public.subscriptions 
SET status = 'expired'
WHERE end_date IS NOT NULL 
  AND end_date < NOW() 
  AND status = 'active';