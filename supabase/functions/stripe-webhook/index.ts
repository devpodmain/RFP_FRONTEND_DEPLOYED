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
    console.log("Stripe webhook received");

    const stripeKey = "";

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });

    // Create Supabase client with service role for database operations
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const signature = req.headers.get("stripe-signature");
    const body = await req.text();

    // Get webhook secret from environment
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!webhookSecret) {
      console.error("Webhook secret not configured");
      return new Response("Webhook secret not configured", { status: 500 });
    }

    // Verify webhook signature for security
    let event;
    try {
      if (!signature) {
        throw new Error("No signature provided");
      }
      
      event = await stripe.webhooks.constructEvent(body, signature, webhookSecret);
      console.log("Webhook signature verified successfully");
      console.log("Received webhook event:", event.type);
      console.log("Event ID:", event.id);
    } catch (err) {
      console.error("Webhook signature verification failed:", err.message);
      return new Response(`Webhook Error: ${err.message}`, { status: 400 });
    }

    console.log("Processing event:", event.type);

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        console.log("Checkout session completed:", session.id);

        if (session.mode === "payment") {
          const customerId = session.customer;
          const userId = session.metadata?.user_id;
          const planName = session.metadata?.plan_name;
          const rfpLimit = parseInt(session.metadata?.rfp_daily_limit || "1");
          const durationDays = parseInt(session.metadata?.duration_days || "0");

          console.log("Session metadata:", { userId, planName, rfpLimit, durationDays });

          if (!userId || !planName) {
            console.error("Missing metadata in session:", session.metadata);
            break;
          }

          // Create or update subscription record for one-time payment
          const endDate = new Date();
          endDate.setDate(endDate.getDate() + durationDays);

          const { error: subscriptionError } = await supabase
            .from('subscriptions')
            .upsert({
              user_id: userId,
              plan_name: planName,
              status: 'active',
              rfp_limit: rfpLimit,
              rfp_used_today: 0,
              start_date: new Date().toISOString(),
              end_date: endDate.toISOString(),
              stripe_customer_id: customerId as string,
            }, {
              onConflict: 'user_id,plan_name'
            });

          if (subscriptionError) {
            console.error('Error creating subscription:', subscriptionError);
            break;
          }

          // Generate detailed invoice with proper line items
          let invoiceId = null;
          try {
            const invoice = await stripe.invoices.create({
              customer: customerId as string,
              auto_advance: false,
              collection_method: 'charge_automatically',
              description: `Payment for ${planName} Plan`,
              metadata: {
                user_id: userId,
                user_email: session.metadata?.user_email || '',
                plan_name: planName,
                plan_id: session.metadata?.plan_id || '',
                session_id: session.id,
                rfp_daily_limit: rfpLimit.toString(),
                duration_days: durationDays.toString(),
              }
            });

            // Add invoice item with detailed description
            await stripe.invoiceItems.create({
              customer: customerId as string,
              invoice: invoice.id,
              amount: session.amount_total || 0,
              currency: session.currency || 'usd',
              description: `${planName} Plan - ${rfpLimit} daily RFPs for ${durationDays} days`,
              metadata: {
                plan_name: planName,
                user_id: userId,
              }
            });

            const paidInvoice = await stripe.invoices.pay(invoice.id);
            invoiceId = paidInvoice.id;

            console.log('Invoice created and paid successfully:', invoiceId);
          } catch (invoiceError) {
            console.error('Error creating/paying invoice:', invoiceError);
            // Don't throw error for invoice issues - the payment was successful
            console.log('Continuing without invoice generation');
          }

          // Create transaction record with comprehensive details
          const { error: transactionError } = await supabase
            .from('transactions')
            .insert({
              user_id: userId,
              amount: session.amount_total || 0,
              currency: session.currency || 'usd',
              status: 'completed',
              plan_name: planName,
              stripe_customer_id: customerId as string,
              stripe_payment_intent: session.payment_intent as string,
              stripe_invoice_id: invoiceId,
            });

          if (transactionError) {
            console.error('Error creating transaction:', transactionError);
          } else {
            console.log("Payment processed successfully for user:", userId);
          }
        }
        break;
      }

      // Note: No longer handling subscription events since we switched to one-time payments
      // If you still have active subscriptions, you may want to cancel them manually in Stripe Dashboard

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(JSON.stringify({ 
      error: error.message || "Webhook processing failed" 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});