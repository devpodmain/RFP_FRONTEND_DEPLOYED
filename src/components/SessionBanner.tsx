import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AlertCircle, LogIn, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useState } from 'react';

const SessionBanner = () => {
  const [refreshing, setRefreshing] = useState(false);

  const openLogin = () => {
    window.open('/login', '_blank', 'noopener');
  };

  const recheck = async () => {
    try {
      setRefreshing(true);
      // Attempt to refresh session to pick up cross-tab login
      await supabase.auth.refreshSession();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      <Card className="mx-auto max-w-4xl border-b rounded-none bg-secondary text-secondary-foreground">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4" />
            <span>Your session expired. Your work is safe. Please re-login in a new tab.</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={openLogin}>
              <LogIn className="h-4 w-4 mr-1" /> Open Login
            </Button>
            <Button size="sm" onClick={recheck} disabled={refreshing}>
              <RefreshCw className={`h-4 w-4 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
              I've logged in
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SessionBanner;
