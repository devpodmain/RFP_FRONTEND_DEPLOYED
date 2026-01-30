-- Fix the ambiguous column reference in get_user_active_subscription function
CREATE OR REPLACE FUNCTION public.get_user_active_subscription(user_id uuid)
 RETURNS TABLE(id uuid, plan_name text, rfp_limit integer, rfp_used_today integer, status text, start_date timestamp with time zone, end_date timestamp with time zone, is_expired boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    subscription_record RECORD;
    needs_reset BOOLEAN DEFAULT FALSE;
BEGIN
    -- Get the user's active subscription
    SELECT s.id, s.plan_name, s.rfp_limit, s.rfp_used_today, s.status, s.start_date, s.end_date, s.updated_at
    INTO subscription_record
    FROM public.subscriptions s
    WHERE s.user_id = get_user_active_subscription.user_id
      AND s.status IN ('active', 'expired')
    ORDER BY s.created_at DESC
    LIMIT 1;
    
    -- Check if subscription exists
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Check if we need to reset the daily counter (if last update was on a different date)
    IF DATE(subscription_record.updated_at) < CURRENT_DATE THEN
        needs_reset := TRUE;
    END IF;
    
    -- Reset the daily counter if needed
    IF needs_reset THEN
        UPDATE public.subscriptions 
        SET rfp_used_today = 0,
            updated_at = NOW()
        WHERE public.subscriptions.id = subscription_record.id;
        
        -- Update the record for return
        subscription_record.rfp_used_today := 0;
    END IF;
    
    -- Return the subscription data with proper expiry check
    RETURN QUERY
    SELECT 
        subscription_record.id,
        subscription_record.plan_name,
        subscription_record.rfp_limit,
        subscription_record.rfp_used_today,
        CASE 
            WHEN subscription_record.end_date IS NOT NULL AND subscription_record.end_date < NOW() THEN 'expired'
            ELSE subscription_record.status
        END as status,
        subscription_record.start_date,
        subscription_record.end_date,
        CASE 
            WHEN subscription_record.end_date IS NOT NULL AND subscription_record.end_date < NOW() THEN TRUE
            ELSE FALSE
        END as is_expired;
END;
$function$;