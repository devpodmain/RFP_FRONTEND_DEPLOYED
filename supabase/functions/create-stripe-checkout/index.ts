// Stripe Checkout Edge Function - Version 2.1.0 - Force Redeployment
// This file creates Stripe checkout sessions with enhanced secret management and debugging

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, cache-control, x-request-id",
};

// Request tracking to prevent duplicates
const processedRequests = new Map<string, { timestamp: number; result: any }>();
const REQUEST_TIMEOUT = 5 * 60 * 1000; // 5 minutes

// Enhanced logging function
const logStep = (step: string, details?: any, requestId?: string) => {
  const timestamp = new Date().toISOString();
  const reqId = requestId ? `[${requestId}] ` : '';
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`${timestamp} ${reqId}${step}${detailsStr}`);
};

// Cleanup old processed requests
const cleanupOldRequests = () => {
  const now = Date.now();
  for (const [key, value] of processedRequests.entries()) {
    if (now - value.timestamp > REQUEST_TIMEOUT) {
      processedRequests.delete(key);
    }
  }
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  logStep("🚀 Starting create-stripe-checkout function", { method: req.method }, requestId);

  try {
    // Clean up old requests periodically
    cleanupOldRequests();

    // Initialize Supabase clients
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    // Hardcoded Stripe secret key
    const stripeSecretKey = "";

    // Enhanced environment validation
    const envStatus = {
      supabaseUrl: !!supabaseUrl,
      supabaseAnonKey: !!supabaseAnonKey,
      supabaseServiceKey: !!supabaseServiceKey,
      stripeSecretKey: !!stripeSecretKey,
      stripeKeyLength: stripeSecretKey?.length || 0,
      stripeKeyStart: stripeSecretKey?.substring(0, 8) || 'none',
      allEnvKeys: Object.keys(Deno.env.toObject()).sort()
    };
    
    logStep("🔍 Environment validation", envStatus, requestId);

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      logStep("❌ Missing Supabase configuration", envStatus, requestId);
      throw new Error("Missing Supabase configuration");
    }

    // Critical: Validate Stripe key early and provide clear error
    if (!stripeSecretKey || stripeSecretKey.length < 20) {
      logStep("❌ STRIPE_SECRET_KEY validation failed", {
        keyExists: !!stripeSecretKey,
        keyLength: stripeSecretKey?.length || 0,
        expectedFormat: "Should start with s1k_1test_ or s1k_1live_",
        suggestion: "Check Supabase Edge Function secrets configuration"
      }, requestId);
      throw new Error("STRIPE_SECRET_KEY not found or invalid - please ensure it's properly set in Supabase Edge Function secrets");
    }

    logStep("✅ Supabase configuration verified", undefined, requestId);

    // Create Supabase client for user authentication
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

    // Create service role client for database operations
    const supabaseService = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    logStep("🔐 Authenticating user request", undefined, requestId);
    
    // Get authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header provided");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError) {
      logStep("❌ Authentication failed", { error: userError.message }, requestId);
      throw new Error(`Authentication error: ${userError.message}`);
    }

    const user = userData.user;
    if (!user?.email) {
      throw new Error("User not authenticated or email not available");
    }

    logStep("✅ User authenticated", { userId: user.id, email: user.email }, requestId);

    // Parse request body
    const body = await req.json();
    const { plan_name, price_usd, duration_days, request_id: clientRequestId, user_id } = body;
    
    // Use client request ID if provided, otherwise use our generated one
    const finalRequestId = clientRequestId || requestId;
    
    logStep("📋 Request details", { 
      planName: plan_name, 
      priceUsd: price_usd, 
      durationDays: duration_days,
      clientRequestId,
      userId: user_id
    }, finalRequestId);

    // Check for duplicate requests
    const requestKey = `${user.id}-${plan_name}`;
    if (processedRequests.has(requestKey)) {
      const existing = processedRequests.get(requestKey)!;
      if (Date.now() - existing.timestamp < REQUEST_TIMEOUT) {
        logStep("⚠️ Duplicate request detected, returning cached result", { requestKey }, finalRequestId);
        return new Response(JSON.stringify(existing.result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
    }

    // Validate required fields
    if (!plan_name || price_usd === undefined) {
      throw new Error("Missing required fields: plan_name and price_usd are required");
    }

    // Fetch plan details from database
    logStep("🔍 Fetching plan details from database", { planName: plan_name }, finalRequestId);
    const { data: planData, error: planError } = await supabaseService
      .from("plan_definitions")
      .select("*")
      .eq("plan_name", plan_name)
      .single();

    if (planError) {
      logStep("❌ Plan not found in database", { error: planError.message }, finalRequestId);
      throw new Error(`Plan not found: ${planError.message}`);
    }

    logStep("✅ Plan found", { plan: planData }, finalRequestId);

    // Handle Trial plan (direct subscription creation)
    if (plan_name === "Trial") {
      logStep("🎯 Processing Trial plan activation", undefined, finalRequestId);
      
      try {
        // Create subscription directly in database
        const { data: subscription, error: subError } = await supabaseService
          .from("subscriptions")
          .upsert({
            user_id: user.id,
            plan_name: "Trial",
            status: "active",
            rfp_limit: planData.rfp_daily_limit || 1,
            rfp_used_today: 0,
            start_date: new Date().toISOString(),
            end_date: duration_days ? new Date(Date.now() + duration_days * 24 * 60 * 60 * 1000).toISOString() : null,
          }, { onConflict: 'user_id' })
          .select()
          .single();

        if (subError) {
          logStep("❌ Trial subscription creation failed", { error: subError.message }, finalRequestId);
          throw new Error(`Failed to create trial subscription: ${subError.message}`);  
        }

        logStep("✅ Trial subscription created successfully", { subscription }, finalRequestId);
        
        const result = { trial: true, subscription };
        processedRequests.set(requestKey, { timestamp: Date.now(), result });
        
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      } catch (trialError) {
        logStep("❌ Trial processing error", { error: trialError }, finalRequestId);
        throw trialError;
      }
    }

    // Handle paid plans with Stripe
    logStep("💳 Processing paid plan with Stripe", { planName: plan_name }, finalRequestId);
    
    // Use the already validated Stripe key from environment check
    logStep("✅ Using validated Stripe secret key", { 
      keyLength: stripeSecretKey.length,
      keyPrefix: stripeSecretKey.substring(0, 8)
    }, finalRequestId);

    // Initialize Stripe with validated key
    const stripe = new Stripe(stripeSecretKey, { apiVersion: "2023-10-16" });
    logStep("✅ Stripe client initialized", undefined, finalRequestId);

    // Check if customer exists
    logStep("🔍 Checking for existing Stripe customer", { email: user.email }, finalRequestId);
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    
    let customerId: string;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("✅ Found existing customer", { customerId }, finalRequestId);
    } else {
      logStep("🆕 Creating new Stripe customer", { email: user.email }, finalRequestId);
      const customer = await stripe.customers.create({ email: user.email });
      customerId = customer.id;
      logStep("✅ New customer created", { customerId }, finalRequestId);
    }

    // Create checkout session
    logStep("🛒 Creating Stripe checkout session", { 
      customerId, 
      planName: plan_name,
      priceUsd: price_usd
    }, finalRequestId);

    const origin = req.headers.get("origin") || "http://localhost:3000";
    const sessionData = {
      customer: customerId,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${plan_name} Plan`,
              description: planData.description || `${plan_name} subscription with ${planData.rfp_daily_limit} daily RFPs for ${planData.duration_days} days`,
              metadata: {
                plan_name: plan_name,
                rfp_daily_limit: planData.rfp_daily_limit?.toString() || '1',
                duration_days: planData.duration_days?.toString() || '30',
              }
            },
            unit_amount: price_usd,
          },
          quantity: 1,
        },
      ],
      mode: "payment" as const,
      // Prevent saving payment method for future payments
      payment_intent_data: {
        setup_future_usage: undefined, // This prevents card storage
      },
      // Request invoice creation
      invoice_creation: {
        enabled: true,
      },
      success_url: `${origin}/success?status=success&plan=${encodeURIComponent(plan_name)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/subscription?status=cancelled`,
      metadata: {
        user_id: user.id,
        user_email: user.email || '',
        plan_name: plan_name,
        plan_id: planData.id,
        price_usd: price_usd.toString(),
        rfp_daily_limit: planData.rfp_daily_limit?.toString() || '1',
        duration_days: planData.duration_days?.toString() || '30',
        request_id: finalRequestId
      },
    };

    const session = await stripe.checkout.sessions.create(sessionData);
    
    logStep("✅ Stripe checkout session created successfully", { 
      sessionId: session.id, 
      sessionUrl: session.url 
    }, finalRequestId);

    const result = { url: session.url, session_id: session.id };
    processedRequests.set(requestKey, { timestamp: Date.now(), result });

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("❌ ERROR in create-stripe-checkout", { 
      message: errorMessage,
      stack: error instanceof Error ? error.stack : undefined 
    }, requestId);
    
    return new Response(JSON.stringify({ 
      error: errorMessage,
      request_id: requestId,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});