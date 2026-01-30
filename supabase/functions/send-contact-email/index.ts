import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
const handler = async (req)=>{
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders
    });
  }
  try {
    const { name, email, subject, message } = await req.json();
    if (!name || !email || !subject || !message) {
      return new Response(JSON.stringify({
        error: "Missing required fields"
      }), {
        status: 400,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders
        }
      });
    }
    // Send email to PropEase team
    const teamEmailResponse = await resend.emails.send({
      from: `PropEase Contact <noreply@propease.ai>`,
      replyTo: email,
      to: [
        "support@propease.ai",
        "nkrvivek@gmail.com",
        "saranya@actechsoft.com"
      ],
      subject: `PropEase Contact Form: ${subject}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">PropEase</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 16px;">New Contact Form Submission</p>
          </div>
          
          <div style="padding: 30px; background: white; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="background: #f8fafc; padding: 24px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
              <h3 style="color: #334155; margin: 0 0 16px 0; font-size: 18px;">Contact Details</h3>
              <p style="margin: 8px 0; color: #475569;"><strong>Name:</strong> ${name}</p>
              <p style="margin: 8px 0; color: #475569;"><strong>Email:</strong> ${email}</p>
              <p style="margin: 8px 0; color: #475569;"><strong>Subject:</strong> ${subject}</p>
            </div>
            
            <div style="margin: 24px 0;">
              <h3 style="color: #334155; margin: 0 0 12px 0; font-size: 16px; font-weight: 600;">Message:</h3>
              <div style="background: #ffffff; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; line-height: 1.6; color: #475569;">
                ${message.replace(/\n/g, '<br>')}
              </div>
            </div>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px;">
              <p style="margin: 0;">This message was sent through the PropEase contact form.</p>
              <p style="margin: 8px 0 0 0;">You can reply directly to this email to respond to ${name}.</p>
            </div>
          </div>
        </div>
      `
    });
    // Send confirmation email to the user
    const userConfirmationResponse = await resend.emails.send({
      from: "PropEase Team <noreply@propease.ai>",
      to: [
        email
      ],
      subject: "Thank you for contacting PropEase!",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">PropEase</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 16px;">AI-Powered RFP Solutions</p>
          </div>
          
          <div style="padding: 30px; background: white; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #334155; margin: 0 0 16px 0; font-size: 24px; font-weight: 600;">Thank you for reaching out!</h2>
            
            <p style="color: #475569; line-height: 1.6; margin: 16px 0;">Hi ${name},</p>
            
            <p style="color: #475569; line-height: 1.6; margin: 16px 0;">
              We've received your message about "<strong>${subject}</strong>" and our team will get back to you within 24 hours.
            </p>
            
            <div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 24px 0; border-left: 4px solid #667eea;">
              <p style="color: #475569; margin: 0; font-size: 14px;">
                <strong>Your message:</strong><br>
                ${message.replace(/\n/g, '<br>')}
              </p>
            </div>
            
            <p style="color: #475569; line-height: 1.6; margin: 16px 0;">
              In the meantime, feel free to explore our AI-powered RFP generation platform and see how we can streamline your proposal process.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://propease.ai" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">
                Visit PropEase
              </a>
            </div>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px; text-align: center;">
              <p style="margin: 0;">Best regards,<br><strong>The PropEase Team</strong></p>
              <p style="margin: 8px 0 0 0; font-size: 12px;">This is an automated confirmation. Please don't reply to this email.</p>
            </div>
          </div>
        </div>
      `
    });
    console.log("Contact emails sent successfully:", {
      teamEmailResponse,
      userConfirmationResponse
    });
    return new Response(JSON.stringify({
      success: true,
      teamEmailResponse,
      userConfirmationResponse
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders
      }
    });
  } catch (error) {
    console.error("Error in send-contact-email function:", error);
    return new Response(JSON.stringify({
      error: error.message
    }), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders
      }
    });
  }
};
serve(handler);