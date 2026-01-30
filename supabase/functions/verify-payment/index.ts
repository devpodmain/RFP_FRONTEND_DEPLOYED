import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("🔍 Starting payment verification");

    // Create Supabase client with service role (no auth needed)
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Try to get authenticated user if auth header exists
    let userEmail = null;
    let userId = null;
    
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      try {
        console.log("🔐 Attempting authentication with provided token");
        const token = authHeader.replace("Bearer ", "");
        
        // Create client for auth specifically 
        const authClient = createClient(
          Deno.env.get("SUPABASE_URL") ?? "",
          Deno.env.get("SUPABASE_ANON_KEY") ?? ""
        );
        
        const { data: userData, error: userError } = await authClient.auth.getUser(token);
        if (!userError && userData.user) {
          userEmail = userData.user.email;
          userId = userData.user.id;
          console.log("✅ Authenticated user found:", userEmail);
        } else {
          console.log("⚠️ Auth failed:", userError?.message);
        }
      } catch (authError) {
        console.log("⚠️ Auth token invalid, will use session email instead:", authError);
      }
    } else {
      console.log("ℹ️ No auth header provided, proceeding with session-only verification");
    }

    const { session_id } = await req.json();
    if (!session_id) {
      throw new Error("Session ID is required");
    }

    console.log("🔍 Verifying session:", session_id);

    // Initialize Stripe with hardcoded secret key
    const stripeKey = "";
    console.log("✅ Using hardcoded Stripe secret key");
    if (!stripeKey) {
      throw new Error("Stripe secret key not configured");
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });

    // Retrieve the checkout session
    const session = await stripe.checkout.sessions.retrieve(session_id);
    console.log("📋 Session retrieved:", { 
      status: session.payment_status, 
      mode: session.mode,
      customer: session.customer,
      customer_email: session.customer_details?.email 
    });

    if (session.payment_status !== "paid") {
      throw new Error("Payment not completed");
    }

    // Get customer email from session
    const customerEmail = session.customer_details?.email;
    if (!customerEmail) {
      throw new Error("No customer email found in session");
    }

    // Handle one-time payment mode (no subscription)
    console.log("💳 Processing one-time payment, mode:", session.mode);

    // Determine plan details from metadata
    const planName = session.metadata?.plan_name || "Trial";
    let rfpLimit = parseInt(session.metadata?.rfp_limit || "1");
    let durationDays = parseInt(session.metadata?.duration_days || "0");
    
    // Fetch plan details from database if not in metadata
    const { data: planData } = await supabase
      .from("plan_definitions")
      .select("rfp_daily_limit, duration_days")
      .eq("plan_name", planName)
      .single();
    
    if (planData) {
      if (!session.metadata?.rfp_limit) {
        rfpLimit = planData.rfp_daily_limit || 1;
      }
      if (!session.metadata?.duration_days) {
        durationDays = planData.duration_days || 0;
      }
      console.log("📊 Using plan data from database:", { rfpLimit, durationDays });
    }

    console.log("📊 Plan details:", { planName, rfpLimit, customerEmail });

    // Use authenticated user if available, otherwise find/create user by email
    if (!userId) {
      // Find or create user based on email from Stripe session
      const { data: existingUsers } = await supabase
        .from('users')
        .select('*')
        .eq('email', customerEmail)
        .limit(1);

      if (existingUsers && existingUsers.length > 0) {
        userId = existingUsers[0].id;
        console.log("✅ Found existing user:", userId);
      } else {
        // Create new user record
        const { data: newUser, error: userError } = await supabase
          .from('users')
          .insert({ 
            email: customerEmail,
            name: session.customer_details?.name || null
          })
          .select()
          .single();

        if (userError) {
          console.error("❌ Error creating user:", userError);
          throw new Error(`Failed to create user: ${userError.message}`);
        }
        
        userId = newUser.id;
        console.log("✅ Created new user:", userId);
      }
    }

    // Create or update subscription record for one-time payment
    const startDate = new Date();
    const endDate = durationDays > 0 ? new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000) : null;
    
    const subscriptionData = {
      user_id: userId,
      plan_name: planName,
      rfp_limit: rfpLimit,
      rfp_used_today: 0,
      stripe_customer_id: session.customer as string,
      stripe_subscription_id: null, // No subscription for one-time payments
      status: "active",
      start_date: startDate.toISOString(),
      end_date: endDate?.toISOString() || null,
    };

    const { error: subError } = await supabase
      .from("subscriptions")
      .upsert(subscriptionData, { 
        onConflict: 'user_id',
        ignoreDuplicates: false 
      });

    if (subError) {
      console.error("❌ Error creating subscription:", subError);
      throw new Error(`Failed to create subscription: ${subError.message}`);
    }

    console.log("✅ Subscription created/updated successfully");

    // Create transaction record
    const { error: txError } = await supabase
      .from("transactions")
      .insert({
        user_id: userId,
        plan_name: planName,
        amount: session.amount_total || 0,
        currency: session.currency || "usd",
        stripe_payment_intent: session.payment_intent as string,
        stripe_customer_id: session.customer as string,
        status: "paid",
      });

    if (txError) {
      console.error("❌ Error creating transaction:", txError);
      // Don't fail the whole process for transaction logging error
    } else {
      console.log("✅ Transaction recorded successfully");
    }

    // Return subscription details
    return new Response(JSON.stringify({
      success: true,
      subscription: {
        plan_name: planName,
        rfp_limit: rfpLimit,
        status: "active",
        start_date: subscriptionData.start_date,
        end_date: subscriptionData.end_date
      }
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("❌ Payment verification error:", error);
    return new Response(JSON.stringify({ 
      error: error.message || "Payment verification failed" 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});