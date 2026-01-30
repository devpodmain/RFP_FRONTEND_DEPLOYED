import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.51.0'

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Initialize Supabase client
const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface PasswordResetEmailRequest {
  email: string;
  resetLink: string;
  userName?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, resetLink, userName }: PasswordResetEmailRequest = await req.json();

    if (!email || !resetLink) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Get user name from profiles table if not provided
    let displayName = userName || 'User';
    if (!userName) {
      try {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('contact_name')
          .eq('email', email)
          .single();
        
        if (profile?.contact_name) {
          displayName = profile.contact_name;
        }
      } catch (error) {
        console.log('Could not fetch user profile, using default name');
      }
    }

    // Send password reset email
    const resetEmailResponse = await resend.emails.send({
      from: "PropEase Security <security@propease.ai>",
      to: [email],
      subject: "Reset Your PropEase Password",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">PropEase</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 16px;">Password Reset Request</p>
          </div>
          
          <div style="padding: 40px; background: white; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #334155; margin: 0 0 20px 0; font-size: 24px; font-weight: 600;">Reset Your Password</h2>
            
            <p style="color: #475569; line-height: 1.6; margin: 20px 0; font-size: 16px;">
              Hello ${displayName},
            </p>
            
            <p style="color: #475569; line-height: 1.6; margin: 20px 0;">
              We received a request to reset your password for your PropEase account.
            </p>
            
            <p style="color: #475569; line-height: 1.6; margin: 20px 0;">
              Click the button below to create a new password:
            </p>
            
            <div style="text-align: center; margin: 40px 0;">
              <a href="${resetLink}" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block; font-size: 16px; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);">
                Reset Password
              </a>
            </div>
            
            <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 30px 0; border: 1px solid #f59e0b;">
              <p style="color: #92400e; margin: 0; font-size: 14px;">
                <strong>⏰ Important:</strong> This password reset link will expire in 15 minutes for security reasons.
              </p>
            </div>
            
            <p style="color: #475569; line-height: 1.6; margin: 20px 0; font-size: 14px;">
              If the button above doesn't work, copy and paste this link into your browser:
            </p>
            
            <div style="background: #f1f5f9; padding: 15px; border-radius: 6px; word-break: break-all; font-family: monospace; font-size: 12px; color: #475569; margin: 20px 0;">
              ${resetLink}
            </div>
            
            <div style="background: #fee2e2; padding: 20px; border-radius: 8px; margin: 30px 0; border: 1px solid #f87171;">
              <p style="color: #dc2626; margin: 0; font-size: 14px;">
                <strong>⚠️ Security Notice:</strong> If you didn't request this change, you can ignore this email. Your password will remain the same.
              </p>
            </div>
            
            <div style="margin-top: 40px; padding-top: 30px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px; text-align: center;">
              <p style="margin: 0 0 8px 0;">Thanks,</p>
              <p style="margin: 0; font-weight: 600; color: #334155;">The PropEase Team</p>
              <p style="margin: 16px 0 0 0; font-size: 12px;">
                You're receiving this email because you have an account with PropEase.<br>
                This is an automated security email. Please don't reply to this address.
              </p>
            </div>
          </div>
        </div>
      `,
    });

    console.log("Password reset email sent successfully:", resetEmailResponse);

    return new Response(JSON.stringify({ 
      success: true, 
      resetEmailResponse 
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-password-reset-email function:", error);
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