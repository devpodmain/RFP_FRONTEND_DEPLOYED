-- Create function to safely increment RFP usage for a user's active subscription
CREATE OR REPLACE FUNCTION public.increment_rfp_usage(user_id_param UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
DECLARE
    subscription_record RECORD;
BEGIN
    -- Get the user's active subscription
    SELECT id, rfp_used_today, rfp_limit, status, end_date
    INTO subscription_record
    FROM public.subscriptions 
    WHERE user_id = user_id_param 
      AND status = 'active'
      AND (end_date IS NULL OR end_date > NOW())
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Check if subscription exists and is valid
    IF NOT FOUND THEN
        RAISE LOG 'No active subscription found for user %', user_id_param;
        RETURN FALSE;
    END IF;
    
    -- Check if user has reached their daily limit
    IF subscription_record.rfp_used_today >= subscription_record.rfp_limit THEN
        RAISE LOG 'User % has reached daily RFP limit', user_id_param;
        RETURN FALSE;
    END IF;
    
    -- Increment the usage counter
    UPDATE public.subscriptions 
    SET rfp_used_today = rfp_used_today + 1,
        updated_at = NOW()
    WHERE id = subscription_record.id;
    
    RAISE LOG 'Incremented RFP usage for user % subscription %', user_id_param, subscription_record.id;
    RETURN TRUE;
END;
$$;