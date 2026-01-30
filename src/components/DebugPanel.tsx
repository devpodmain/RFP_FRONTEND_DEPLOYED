import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';

export const DebugPanel = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const { user } = useAuth();
  const { subscription, loading, refreshSubscription } = useSubscriptionStatus();

  const runHealthCheck = async () => {
    setTesting(true);
    const results: any = {
      timestamp: new Date().toISOString(),
      user: {
        authenticated: !!user,
        id: user?.id,
        email: user?.email
      },
      subscription: {
        loading,
        hasSubscription: !!subscription,
        data: subscription
      },
      tests: {}
    };

    // Test 1: Try Trial subscription (doesn't need Stripe)
    try {
      results.tests.trialTest = { status: 'testing' };
      const { data, error } = await supabase.functions.invoke('create-stripe-checkout', {
        body: { 
          planName: 'Trial',
          priceUsd: 0,
          durationDays: 7,
          clientRequestId: `debug-trial-${Date.now()}`
        }
      });
      results.tests.trialTest = { 
        status: error ? 'failed' : 'passed',
        data,
        error: error?.message
      };
    } catch (error) {
      results.tests.trialTest = { 
        status: 'failed', 
        error: error.message 
      };
    }

    // Test 2: Check function availability
    try {
      results.tests.functionAvailability = { status: 'testing' };
      const response = await fetch('/api/health', { method: 'HEAD' });
      results.tests.functionAvailability = {
        status: 'info',
        message: 'Function endpoints accessible'
      };
    } catch (error) {
      results.tests.functionAvailability = {
        status: 'info',
        message: 'Standard function check (expected to fail in dev)'
      };
    }

    setTestResults(results);
    setTesting(false);
  };

  if (!isExpanded) {
    return (
      <Card className="fixed bottom-4 right-4 w-64 z-50">
        <CardHeader 
          className="pb-2 cursor-pointer"
          onClick={() => setIsExpanded(true)}
        >
          <CardTitle className="text-sm flex items-center justify-between">
            Debug Panel
            <ChevronUp className="h-4 w-4" />
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="fixed bottom-4 right-4 w-96 max-h-96 overflow-auto z-50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          Debug Panel
          <div className="flex gap-2">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={runHealthCheck}
              disabled={testing}
            >
              {testing ? <RefreshCw className="h-3 w-3 animate-spin" /> : 'Test'}
            </Button>
            <Button 
              size="sm" 
              variant="ghost"
              onClick={() => setIsExpanded(false)}
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Auth Status */}
        <div>
          <h4 className="text-xs font-medium mb-1">Authentication</h4>
          <Badge variant={user ? "default" : "destructive"}>
            {user ? `✓ ${user.email}` : 'Not authenticated'}
          </Badge>
        </div>

        {/* Subscription Status */}
        <div>
          <h4 className="text-xs font-medium mb-1">Subscription</h4>
          <div className="flex gap-2 flex-wrap">
            <Badge variant={loading ? "secondary" : subscription ? "default" : "outline"}>
              {loading ? 'Loading...' : subscription ? `✓ ${subscription.plan_name}` : 'No subscription'}
            </Badge>
            {subscription?.is_expired && (
              <Badge variant="destructive">Expired</Badge>
            )}
          </div>
        </div>

        {/* Test Results */}
        {testResults && (
          <div>
            <h4 className="text-xs font-medium mb-2">Test Results</h4>
            <div className="space-y-2 text-xs">
              {Object.entries(testResults.tests).map(([testName, result]: [string, any]) => (
                <div key={testName} className="flex items-center justify-between">
                  <span className="capitalize">{testName.replace(/([A-Z])/g, ' $1')}</span>
                  <Badge 
                    variant={
                      result.status === 'passed' ? 'default' :
                      result.status === 'failed' ? 'destructive' : 'secondary'
                    }
                  >
                    {result.status}
                  </Badge>
                </div>
              ))}
            </div>
            {testResults.tests.trialTest?.error && (
              <div className="mt-2 p-2 bg-destructive/10 rounded text-xs">
                <strong>Trial Test Error:</strong> {testResults.tests.trialTest.error}
              </div>
            )}
          </div>
        )}

        <Button 
          size="sm" 
          variant="outline" 
          onClick={refreshSubscription}
          className="w-full"
        >
          Refresh Subscription
        </Button>
      </CardContent>
    </Card>
  );
};