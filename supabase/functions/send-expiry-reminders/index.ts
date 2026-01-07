import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

interface AdReminder {
  ad_id: string;
  ad_title: string;
  user_email: string;
  user_name: string;
  expires_at: string;
  days_until_expiry: number;
  reminder_type: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const cronSecret = Deno.env.get("CRON_SECRET");
  const cronHeader = req.headers.get("x-cron-secret") ?? "";

  if (!cronSecret || cronHeader !== cronSecret) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }

  console.log("Starting expiry reminder check...");

  try {
    // Create Supabase client with service role for admin access
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get ads needing reminders
    const { data: adsNeedingReminders, error: fetchError } = await supabase
      .rpc('get_ads_needing_reminders');

    if (fetchError) {
      console.error("Error fetching ads needing reminders:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${adsNeedingReminders?.length || 0} ads needing reminders`);

    if (!adsNeedingReminders || adsNeedingReminders.length === 0) {
      return new Response(
        JSON.stringify({ message: "No reminders to send", count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const results = {
      sent: 0,
      failed: 0,
      errors: [] as string[],
    };

    // Process each ad that needs a reminder
    for (const ad of adsNeedingReminders as AdReminder[]) {
      try {
        const expiryDate = new Date(ad.expires_at).toLocaleDateString('en-GB', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });

        const subject = ad.reminder_type === '3_days'
          ? `Your Landa ad "${ad.ad_title}" expires in 3 days`
          : `Reminder: Your Landa ad "${ad.ad_title}" expires tomorrow`;

        const urgencyText = ad.reminder_type === '3_days'
          ? "in 3 days"
          : "tomorrow";

        const emailHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Ad Expiry Reminder</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); padding: 30px; border-radius: 12px 12px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Landa</h1>
            </div>
            
            <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px;">
              <h2 style="color: #1f2937; margin-top: 0;">Hi ${ad.user_name},</h2>
              
              <p>Your ad <strong>"${ad.ad_title}"</strong> will expire <strong>${urgencyText}</strong> on ${expiryDate}.</p>
              
              <p>Once expired, your ad will be automatically archived and will no longer appear in search results.</p>
              
              <div style="background: #dbeafe; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="margin: 0;"><strong>Want to keep your ad visible?</strong></p>
                <p style="margin: 10px 0 0 0;">Log in to Landa and refresh your ad to extend it for another 15 days.</p>
              </div>
              
              <a href="${Deno.env.get("SUPABASE_URL")?.replace('.supabase.co', '.lovable.app')}/my-ads" 
                 style="display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 500; margin-top: 10px;">
                Manage My Ads
              </a>
              
              <p style="margin-top: 30px; color: #6b7280; font-size: 14px;">
                If you no longer need this ad, you can ignore this email and it will be archived automatically.
              </p>
              
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
              
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                This email was sent by Landa, Malta's trusted flatmate finder.
                <br>You received this because you have an active ad on our platform.
              </p>
            </div>
          </body>
          </html>
        `;

        // Send email via Resend
        const { error: emailError } = await resend.emails.send({
          from: "Landa <onboarding@resend.dev>",
          to: [ad.user_email],
          subject: subject,
          html: emailHtml,
        });

        if (emailError) {
          console.error(`Failed to send email to ${ad.user_email}:`, emailError);
          results.failed++;
          results.errors.push(`${ad.ad_id}: ${emailError.message}`);
          continue;
        }

        // Mark reminder as sent
        const { error: markError } = await supabase
          .rpc('mark_reminder_sent', { 
            _ad_id: ad.ad_id, 
            _reminder_type: ad.reminder_type 
          });

        if (markError) {
          console.error(`Failed to mark reminder sent for ad ${ad.ad_id}:`, markError);
          // Email was sent, so we log this but don't count as complete failure
          results.errors.push(`${ad.ad_id}: Email sent but failed to mark: ${markError.message}`);
        }

        results.sent++;
        console.log(`Sent ${ad.reminder_type} reminder for ad ${ad.ad_id} to ${ad.user_email}`);

      } catch (adError: any) {
        console.error(`Error processing ad ${ad.ad_id}:`, adError);
        results.failed++;
        results.errors.push(`${ad.ad_id}: ${adError.message}`);
      }
    }

    console.log(`Reminder job complete: ${results.sent} sent, ${results.failed} failed`);

    return new Response(
      JSON.stringify({
        message: "Reminder job complete",
        sent: results.sent,
        failed: results.failed,
        errors: results.errors.length > 0 ? results.errors : undefined,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error: any) {
    console.error("Error in send-expiry-reminders function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
