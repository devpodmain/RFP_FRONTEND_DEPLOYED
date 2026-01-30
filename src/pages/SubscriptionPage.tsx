import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Star, Mail } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import { useFlowGuard } from "@/contexts/FlowGuardContext";


interface PlanDefinition {
  id: string;
  plan_name: string;
  price_usd: number;
  duration_days: number | null;
  rfp_daily_limit: number | null;
  description: string | null;
}

export default function SubscriptionPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<string | null>(null);
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [planLoading, setPlanLoading] = useState(true);
  const [pendingRequests, setPendingRequests] = useState<Set<string>>(new Set());
  const navigate = useNavigate();
  const { toast } = useToast();
  const flowGuard = useFlowGuard();

  // Enter payment flow when subscription page loads
  useEffect(() => {
    flowGuard.enterFlow('payment');
    console.log('🛡️ SubscriptionPage: Entered payment flow');
    
    return () => {
      flowGuard.exitFlow();
      console.log('🛡️ SubscriptionPage: Exited payment flow');
    };
  }, []);

  // Refresh session on mount to avoid token edge cases during checkout
  useEffect(() => {
    supabase.auth.refreshSession().catch(() => {
      console.log('🔄 SubscriptionPage: Session refresh skipped/failed');
    });
  }, []);

  useEffect(() => {
    loadPlans();
    checkCurrentSubscription();
  }, []);

  const loadPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('plan_definitions')
        .select('*')
        .order('price_usd');

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error loading plans:', error);
      toast({
        title: "Error",
        description: "Failed to load subscription plans",
        variant: "destructive",
      });
    } finally {
      setPlanLoading(false);
    }
  };

  const checkCurrentSubscription = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: subscription } = await supabase
        .from("subscriptions")
        .select("plan_name, status")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();
      
      if (subscription) {
        setCurrentSubscription(subscription.plan_name);
      }
    } catch (error) {
      console.log("No active subscription found");
    }
  };

  const handleSubscribe = async (planName: string) => {
    // IMMEDIATE BUTTON DISABLE - Prevent any duplicate clicks
    if (pendingRequests.has(planName) || isLoading || processingPlan) {
      console.log("🔴 Subscription already in progress for:", planName);
      return;
    }

    // Set loading state IMMEDIATELY before any async operations
    setIsLoading(true);
    setProcessingPlan(planName);
    setPendingRequests(prev => new Set([...prev, planName]));

    // Generate unique request ID to prevent duplicates
    const requestId = `${planName}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    console.log("🔴 handleSubscribe started for plan:", planName, "requestId:", requestId);
    
    try {
      // Handle special cases first
      if (planName === "Enterprise") {
        // Reset states for Enterprise (handled by ContactForm)
        setIsLoading(false);
        setProcessingPlan(null);
        setPendingRequests(prev => {
          const updated = new Set(prev);
          updated.delete(planName);
          return updated;
        });
        return;
      }
      
      if (planName === "Trial") {
        // For trial, redirect to dashboard immediately
        toast({
          title: "Trial Activated!",
          description: "Your trial access has been activated.",
        });
        navigate("/dashboard");
        return;
      }

      // Validate session BEFORE making any API calls
      console.log("🔴 Validating user session...");
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.log("🔴 Session validation error:", sessionError);
        throw new Error("Session validation failed. Please try logging in again.");
      }
      
      if (!session) {
        console.log("🔴 No valid session found");
        toast({
          title: "Authentication Required", 
          description: "Please log in to subscribe to a plan.",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      // Verify token is not expired
      const tokenExpiry = session.expires_at;
      if (tokenExpiry && tokenExpiry * 1000 < Date.now()) {
        console.log("🔴 Session token expired");
        toast({
          title: "Session Expired",
          description: "Your session has expired. Please log in again.",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      console.log("🔴 Session validated successfully, invoking function...");
      const selectedPlan = plans.find(p => p.plan_name === planName);
      
      // Add cache-busting timestamp to force fresh function execution
      const cacheBuster = Date.now();
      
      const { data, error } = await supabase.functions.invoke("create-stripe-checkout", {
        body: { 
          plan_name: planName,
          price_usd: selectedPlan?.price_usd,
          duration_days: selectedPlan?.duration_days,
          request_id: requestId,
          user_id: session.user.id,
          cache_buster: cacheBuster // Force fresh execution
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Cache-Control': 'no-cache',
          'X-Request-ID': requestId,
        },
      });

      console.log("🔴 Function response:", { data, error, requestId, cacheBuster });

      if (error) {
        console.log("🔴 Error from function:", error);
        // Provide more specific error messages
        let errorMessage = "Failed to create subscription. Please try again.";
        if (error.message?.includes("stripe")) {
          errorMessage = "Payment service temporarily unavailable. Please try again in a moment.";
        } else if (error.message?.includes("auth")) {
          errorMessage = "Authentication issue. Please log in again.";
        } else if (error.message?.includes("secret")) {
          errorMessage = "Payment configuration issue. Please contact support.";
        }
        throw new Error(errorMessage);
      }

      if (data?.trial) {
        console.log("🔴 Trial activation successful");
        toast({
          title: "Trial Activated!",
          description: "Your trial subscription has been activated successfully.",
        });
        setCurrentSubscription("Trial");
        navigate("/dashboard");
      } else if (data?.url) {
        console.log("🔴 Redirecting to Stripe checkout URL:", data.url);
        // Open Stripe checkout in a new tab to preserve auth context
        window.open(data.url, '_blank');
        toast({
          title: "Redirecting to Payment",
          description: "Opening Stripe checkout in a new tab...",
        });
      } else {
        console.log("🔴 Invalid response format:", data);
        throw new Error("Invalid response from payment service. Please try again.");
      }

    } catch (error: any) {
      console.error("🔴 Subscription error:", error);
      toast({
        title: "Subscription Failed",
        description: error.message || "Failed to create subscription. Please try again.",
        variant: "destructive",
      });
    } finally {
      console.log("🔴 Clearing loading states for plan:", planName);
      // Always reset states in finally block
      setIsLoading(false);
      setProcessingPlan(null);
      setPendingRequests(prev => {
        const updated = new Set(prev);
        updated.delete(planName);
        return updated;
      });
    }
  };

  if (planLoading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">Loading subscription plans...</p>
          </div>
        </div>
      </Layout>
    );
  }

  const formatPrice = (priceUsd: number, planName: string) => {
    if (planName === "Enterprise") {
      return (
        <div className="flex flex-col items-center">
          <span className="text-lg font-bold">Contact for pricing</span>
        </div>
      );
    }
    if (priceUsd === 0) return "Free";
    const usdAmount = priceUsd / 100;
    return (
      <div className="flex flex-col items-center">
        <span className="text-2xl font-bold">${usdAmount.toFixed(0)}</span>
        <span className="text-sm text-muted-foreground">USD</span>
      </div>
    );
  };

  const formatRfpLimit = (limit: number | null) => {
    if (!limit) return "Unlimited";
    return `${limit} per day`;
  };

  const getPlanFeatures = (plan: PlanDefinition) => {
    const features = [];
    if (plan.rfp_daily_limit) {
      features.push(`${plan.rfp_daily_limit} RFPs per day`);
    } else {
      features.push("Unlimited RFPs");
    }
    
    if (plan.duration_days) {
      features.push(`${plan.duration_days} days access`);
    }
    
    features.push("Email support");
    features.push("PDF export");
    
    if (plan.plan_name !== "Trial") {
      features.push("Search RFPs online");
    }
    
    if (plan.price_usd > 2900) {
      features.push("Priority support");
      features.push("Advanced templates");
    }
    
    if (plan.price_usd > 9900) {
      features.push("24/7 support");
      features.push("Custom integrations");
    }
    
    return features;
  };

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="container mx-auto px-4 py-8">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Choose Your Plan</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Select the perfect plan for your RFP automation needs. Get instant access with one-time payments - no recurring subscriptions.
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="flex flex-wrap justify-center gap-4 max-w-7xl mx-auto">
            {plans.map((plan) => (
              <Card 
                key={plan.id} 
                className={`relative transition-all duration-200 hover:shadow-lg w-56 flex-shrink-0 ${
                  plan.plan_name === "Starter" 
                    ? "border-primary ring-1 ring-primary" 
                    : currentSubscription === plan.plan_name 
                      ? "border-green-500 ring-1 ring-green-500"
                      : ""
                }`}
              >
                {plan.plan_name === "Starter" && (
                  <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-2 py-0.5 text-xs">
                      <Star className="w-3 h-3 mr-1" />
                      Popular
                    </Badge>
                  </div>
                )}
                
                {currentSubscription === plan.plan_name && (
                  <div className="absolute -top-2 right-2">
                    <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-300 text-xs">
                      Current
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-4">
                  <CardTitle className="text-lg font-bold mb-1">{plan.plan_name}</CardTitle>
                  <div className="mb-2">
                    {typeof formatPrice(plan.price_usd, plan.plan_name) === 'string' ? (
                      <div className="text-2xl font-bold">{formatPrice(plan.price_usd, plan.plan_name)}</div>
                    ) : (
                      formatPrice(plan.price_usd, plan.plan_name)
                    )}
                    {plan.price_usd > 0 && plan.duration_days && plan.plan_name !== "Enterprise" && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {plan.duration_days} days
                      </div>
                    )}
                  </div>
                  <CardDescription className="text-xs px-1">{plan.description}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 px-4">
                  <div className="text-center bg-secondary/20 rounded-lg p-2">
                    <div className="text-xs font-medium text-muted-foreground">
                      {plan.plan_name === "Trial" ? "Total Limit" : "Daily Limit"}
                    </div>
                    <div className="text-sm font-bold text-primary">
                      {plan.plan_name === "Trial" ? "1 RFP" : formatRfpLimit(plan.rfp_daily_limit)}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2 text-center text-sm">Features</h4>
                    <ul className="space-y-1">
                      {getPlanFeatures(plan).slice(0, 4).map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-xs">
                          <Check className="w-3 h-3 text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>

                <CardFooter className="p-4 pt-3">
                  {plan.plan_name === "Enterprise" ? (
                    <ContactForm trigger={
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-9 text-xs font-semibold"
                      >
                        <Mail className="w-3 h-3 mr-1" />
                        Contact Sales
                      </Button>
                    } />
                  ) : (
                    <Button
                      variant={currentSubscription === plan.plan_name ? "secondary" : "default"}
                      size="sm"
                      className="w-full h-9 text-xs font-semibold"
                      onClick={() => handleSubscribe(plan.plan_name)}
                      disabled={isLoading || currentSubscription === plan.plan_name || pendingRequests.has(plan.plan_name)}
                    >
                      {processingPlan === plan.plan_name ? (
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Processing...
                        </div>
                      ) : currentSubscription === plan.plan_name ? "✓ Current" : 
                        plan.plan_name === "Trial" ? "Start Trial" : "Get Started"}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>

          {/* Additional Info */}
          <div className="mt-16 space-y-8">
            <div className="bg-card rounded-xl p-8 border">
              <h3 className="text-xl font-semibold text-center mb-4">Why Choose Our Platform?</h3>
              <div className="grid md:grid-cols-3 gap-6 text-center">
                <div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <Check className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-2">Secure & Reliable</h4>
                  <p className="text-sm text-muted-foreground">Bank-grade security with regular backups</p>
                </div>
                <div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <Check className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-2">24/7 Support</h4>
                  <p className="text-sm text-muted-foreground">Get help whenever you need it</p>
                </div>
                <div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <Check className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-2">Easy Integration</h4>
                  <p className="text-sm text-muted-foreground">Seamless workflow integration</p>
                </div>
              </div>
            </div>
            
            <div className="text-center text-sm text-muted-foreground">
              <p className="mb-2">💰 All prices shown in USD</p>
              <p>
                Questions about pricing? <ContactForm trigger={<span className="text-primary hover:underline font-medium cursor-pointer">Contact our sales team</span>} />
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}