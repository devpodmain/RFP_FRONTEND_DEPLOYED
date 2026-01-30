import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.51.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface SendRfpEmailRequest {
  recipientEmail: string;
  documentId: string;
  documentName: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { recipientEmail, documentId, documentName }: SendRfpEmailRequest = await req.json();

    if (!recipientEmail || !documentId || !documentName) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log('📧 Generating signed URL for document:', documentId);

    // Get document details from database
    const { data: document, error: dbError } = await supabase
      .from('final_documents')
      .select('final_pdf_url')
      .eq('id', documentId)
      .single();

    if (dbError || !document) {
      console.error('❌ Failed to find document:', dbError);
      return new Response(
        JSON.stringify({ error: "Document not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Generate signed URL (24 hours expiry for emails)
    let cleanPath = document.final_pdf_url;
    
    // Remove bucket name if it's already included in the path
    if (cleanPath.startsWith('final_documents/')) {
      cleanPath = cleanPath.replace('final_documents/', '');
    }
    
    console.log('📧 Creating signed URL for email, path:', cleanPath);
    
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('final_documents')
      .createSignedUrl(cleanPath, 86400); // 24 hours

    if (signedUrlError) {
      console.error('❌ Failed to create signed URL:', signedUrlError);
      return new Response(
        JSON.stringify({ error: "Failed to generate download link" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log('✅ Signed URL generated successfully');

    const emailResponse = await resend.emails.send({
      from: "PropEase RFP Assistant <noreply@propease.ai>",
      to: [recipientEmail],
      subject: "Your Finalized RFP Document is Ready!",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">PropEase</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 16px;">AI-Powered RFP Solutions</p>
          </div>
          
          <div style="padding: 30px; background: white; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 24px;">
              <div style="background: #f1f5f9; width: 64px; height: 64px; border-radius: 32px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                <span style="font-size: 24px;">📄</span>
              </div>
              <h2 style="color: #334155; margin: 0; font-size: 24px; font-weight: 600;">Your RFP Document is Ready!</h2>
            </div>
            
            <p style="color: #475569; line-height: 1.6; margin: 16px 0; text-align: center;">
              Your finalized RFP document <strong style="color: #334155;">${documentName}</strong> has been successfully processed and is ready for download.
            </p>
            
            <div style="text-align: center; margin: 32px 0;">
              <a href="${signedUrlData.signedUrl}" 
                 target="_blank" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; display: inline-block; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);">
                📄 Download Your RFP Document
              </a>
            </div>
            
            <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 16px; margin: 24px 0;">
              <p style="color: #92400e; margin: 0; font-size: 14px; display: flex; align-items: center;">
                <span style="margin-right: 8px;">🔒</span>
                <strong>Security Notice:</strong> This download link will expire in 24 hours for security purposes.
              </p>
            </div>
            
            <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 24px 0;">
              <h3 style="color: #334155; margin: 0 0 12px 0; font-size: 16px; font-weight: 600;">What's Next?</h3>
              <ul style="color: #475569; margin: 0; padding-left: 20px; line-height: 1.6;">
                <li>Download your RFP document using the link above</li>
                <li>Review the content and make any final adjustments</li>
                <li>Submit your proposal with confidence!</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 24px 0;">
              <p style="color: #475569; margin: 0;">Need to create another RFP?</p>
              <a href="https://propease.ai/dashboard" 
                 style="color: #667eea; text-decoration: none; font-weight: 500;">
                Visit Your Dashboard
              </a>
            </div>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px; text-align: center;">
              <p style="margin: 0;">If you have any questions or need assistance, please don't hesitate to reach out.</p>
              <p style="margin: 8px 0 0 0;">Best regards,<br><strong>The PropEase Team</strong></p>
            </div>
          </div>
        </div>
      `,
    });

    console.log("RFP email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-rfp-email function:", error);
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