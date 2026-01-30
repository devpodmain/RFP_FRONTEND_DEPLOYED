import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface WelcomeEmailRequest {
  email: string;
  name: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, name }: WelcomeEmailRequest = await req.json();

    if (!email || !name) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Send welcome email to the new user
    const welcomeEmailResponse = await resend.emails.send({
      from: "PropEase Team <welcome@propease.ai>",
      to: [email],
      subject: "Welcome to PropEase - Your AI-Powered RFP Solution!",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 32px; font-weight: 700;">Welcome to PropEase!</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 16px 0 0 0; font-size: 18px;">AI-Powered RFP Solutions</p>
          </div>
          
          <div style="padding: 40px; background: white; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #334155; margin: 0 0 20px 0; font-size: 26px; font-weight: 600;">Hello ${name}! 🎉</h2>
            
            <p style="color: #475569; line-height: 1.6; margin: 20px 0; font-size: 16px;">
              Thank you for joining PropEase! Your account has been successfully created and you're now part of a growing community of professionals who are revolutionizing the RFP process with AI.
            </p>
            
            <div style="background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%); padding: 30px; border-radius: 12px; margin: 30px 0; text-align: center;">
              <h3 style="color: #334155; margin: 0 0 16px 0; font-size: 20px; font-weight: 600;">🚀 What's Next?</h3>
              <ul style="color: #475569; list-style: none; padding: 0; margin: 0; text-align: left;">
                <li style="margin: 12px 0; padding-left: 24px; position: relative;">
                  <span style="position: absolute; left: 0; color: #667eea; font-weight: bold;">✓</span>
                  Confirm your email address to activate your account
                </li>
                <li style="margin: 12px 0; padding-left: 24px; position: relative;">
                  <span style="position: absolute; left: 0; color: #667eea; font-weight: bold;">✓</span>
                  Complete your profile setup
                </li>
                <li style="margin: 12px 0; padding-left: 24px; position: relative;">
                  <span style="position: absolute; left: 0; color: #667eea; font-weight: bold;">✓</span>
                  Upload your first RFP document
                </li>
                <li style="margin: 12px 0; padding-left: 24px; position: relative;">
                  <span style="position: absolute; left: 0; color: #667eea; font-weight: bold;">✓</span>
                  Experience AI-powered RFP automation
                </li>
              </ul>
            </div>
            
            <div style="background: #f8fafc; padding: 24px; border-radius: 8px; margin: 30px 0; border-left: 4px solid #10b981;">
              <h4 style="color: #334155; margin: 0 0 12px 0; font-size: 16px; font-weight: 600;">💡 Pro Tip</h4>
              <p style="color: #475569; margin: 0; line-height: 1.5;">
                Start with our guided tutorial to make the most of PropEase's powerful AI features. Our system learns from your responses to provide increasingly accurate suggestions.
              </p>
            </div>
            
            <div style="text-align: center; margin: 40px 0;">
              <a href="https://propease.ai/dashboard" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block; font-size: 16px; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);">
                Get Started Now
              </a>
            </div>
            
            <div style="background: #fef7cd; padding: 20px; border-radius: 8px; margin: 30px 0; border: 1px solid #fbbf24;">
              <p style="color: #92400e; margin: 0; font-size: 14px; text-align: center;">
                <strong>Need Help?</strong> Our support team is here to assist you. Reply to this email or visit our help center.
              </p>
            </div>
            
            <div style="margin-top: 40px; padding-top: 30px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px; text-align: center;">
              <p style="margin: 0 0 8px 0;">Welcome to the future of RFP automation!</p>
              <p style="margin: 0; font-weight: 600; color: #334155;">The PropEase Team</p>
              <p style="margin: 16px 0 0 0; font-size: 12px;">
                You're receiving this email because you created an account with PropEase.<br>
                © 2024 PropEase. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      `,
    });

    console.log("Welcome email sent successfully:", welcomeEmailResponse);

    return new Response(JSON.stringify({ 
      success: true, 
      welcomeEmailResponse 
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-welcome-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);