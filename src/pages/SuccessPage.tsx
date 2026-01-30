import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useFlowGuard } from "@/contexts/FlowGuardContext";

export default function SuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { session, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [subscriptionData, setSubscriptionData] = useState<any>(null);
  const flowGuard = useFlowGuard();
  
  const planName = searchParams.get("plan");
  const status = searchParams.get("status");

  // Maintain payment flow protection during verification
  useEffect(() => {
    flowGuard.enterFlow('payment');
    console.log('🛡️ SuccessPage: Entered payment flow for verification');
    
    return () => {
      flowGuard.exitFlow();
      console.log('🛡️ SuccessPage: Exited payment flow');
    };
  }, []);

  // Refresh session on mount to ensure we can verify successfully
  useEffect(() => {
    supabase.auth.refreshSession().catch(() => {
      console.log('🔄 SuccessPage: Session refresh skipped/failed');
    });
  }, []);

  useEffect(() => {
    const verifyPayment = async () => {
      console.log("✅ SuccessPage: Starting payment verification");
      
      if (status !== "success") {
        setIsLoading(false);
        return;
      }

      const sessionId = searchParams.get("session_id");
      if (!sessionId) {
        console.error("❌ No session ID provided");
        setIsLoading(false);
        return;
      }

      // Wait for auth to load, but don't wait forever
      let attempts = 0;
      const maxAttempts = 30; // 15 seconds max wait
      while (authLoading && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 500));
        attempts++;
      }

      try {
        console.log("🔍 Verifying payment for session:", sessionId);
        console.log("🔐 Auth session available:", !!session);
        
        console.log("🔍 Attempting payment verification...");
        
        // Always try authenticated request first, then fallback
        let response;
        let data;
        
        try {
          if (session?.access_token) {
            console.log("✅ Using authenticated Supabase request");
            response = await supabase.functions.invoke('verify-payment', {
              body: { session_id: sessionId }
            });
            
            if (response.error) {
              console.log("⚠️ Supabase invoke failed, trying fallback:", response.error);
              throw new Error("Supabase invoke failed");
            }
            
            data = response.data;
          } else {
            throw new Error("No auth session, using fallback");
          }
        } catch (authError) {
          console.log("⚠️ Authenticated request failed, trying fallback:", authError);
          
          // Fallback to direct fetch
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Origin': window.location.origin
          };
          
          // Include auth header if available
          if (session?.access_token) {
            headers['Authorization'] = `Bearer ${session.access_token}`;
          }
          
          response = await fetch(
            `https://evqfwrzxwwvfklrkakxh.supabase.co/functions/v1/verify-payment`,
            {
              method: 'POST',
              headers,
              body: JSON.stringify({ session_id: sessionId })
            }
          );

          data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Payment verification failed");
          }
        }

        if (data.error) {
          throw new Error(data.error);
        }

        console.log("✅ Payment verified successfully:", data);
        setSubscriptionData(data.subscription);
        
        toast({
          title: "Payment Successful!",
          description: `Your ${data.subscription.plan_name} plan has been activated.`,
        });

      } catch (error) {
        console.error("❌ Payment verification failed:", error);
        toast({
          title: "Verification Failed",
          description: error instanceof Error ? error.message : "Payment verification failed. Please contact support.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    verifyPayment();
  }, [status, searchParams, toast, session, authLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <h2 className="text-lg font-semibold text-center">Processing your subscription...</h2>
            <p className="text-sm text-muted-foreground text-center mt-2">
              Please wait while we confirm your payment.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="h-6 w-6 text-green-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-green-600">
            Payment Successful!
          </CardTitle>
        </CardHeader>
        
        <CardContent className="text-center space-y-4">
          <p className="text-lg">
            Welcome to your <strong>{subscriptionData?.plan_name || planName}</strong> plan!
          </p>
          
          <p className="text-sm text-muted-foreground">
            Your plan has been activated and you now have access to all the features included in your plan.
          </p>

          {subscriptionData && (
            <div className="bg-muted p-4 rounded-lg text-sm">
              <div className="flex justify-between">
                <span>Plan:</span>
                <span className="font-semibold">{subscriptionData.plan_name}</span>
              </div>
              <div className="flex justify-between">
                <span>RFP Limit:</span>
                <span className="font-semibold">{subscriptionData.rfp_limit}</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="font-semibold text-green-600">Active</span>
              </div>
            </div>
          )}

          <div className="space-y-2 pt-4">
            <Button 
              onClick={() => navigate("/dashboard")} 
              className="w-full"
            >
              Go to Dashboard
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => navigate("/subscription")}
              className="w-full"
            >
              Manage Subscription
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}