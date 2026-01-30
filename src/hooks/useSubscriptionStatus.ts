import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface SubscriptionStatus {
  id?: string;
  plan_name?: string;
  rfp_limit?: number;
  rfp_used_today?: number;
  status?: string;
  start_date?: string;
  end_date?: string;
  is_expired?: boolean;
}

export const useSubscriptionStatus = () => {
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const checkSubscriptionStatus = async () => {
    if (!user?.id) {
      setSubscription(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Use the new database function to get active subscription with expiry check
      const { data, error } = await supabase
        .rpc('get_user_active_subscription', { user_id: user.id });

      if (error) {
        setSubscription(null);
        return;
      }

      if (data && data.length > 0) {
        const sub = data[0];
        setSubscription(sub);
      } else {
        setSubscription(null);
      }
    } catch (error) {
      setSubscription(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSubscriptionStatus();
  }, [user?.id]);

  return {
    subscription,
    loading,
    isExpired: subscription?.is_expired || false,
    hasActiveSubscription: subscription && !subscription.is_expired && subscription.status === 'active',
    refreshSubscription: checkSubscriptionStatus
  };
};