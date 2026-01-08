import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const forbiddenFields = new Set([
  "id",
  "user_id",
  "created_at",
  "updated_at",
  "expires_at",
  "refreshed_at",
  "reminder_sent_1_day",
  "reminder_sent_3_days",
  "status",
  "is_featured",
  "is_priority",
]);

const allowedFields = new Set([
  "title",
  "description",
  "location_id",
  "ad_type",
  "budget_min",
  "budget_max",
  "bedrooms",
  "bathrooms",
  "whatsapp_visible",
  "whatsapp_number",
]);

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing Authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server misconfiguration" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const { adId, patch } = await req.json();
    if (!adId || typeof adId !== "string") {
      return new Response(
        JSON.stringify({ error: "adId is required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    if (!patch || typeof patch !== "object") {
      return new Response(
        JSON.stringify({ error: "patch payload is required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    for (const key of Object.keys(patch)) {
      if (forbiddenFields.has(key)) {
        return new Response(
          JSON.stringify({ error: `Field '${key}' cannot be updated` }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
        );
      }
    }

    const { data: ad, error: adError } = await supabase
      .from("ads")
      .select("id, user_id")
      .eq("id", adId)
      .maybeSingle();

    if (adError) {
      console.error("Failed to fetch ad:", adError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch ad" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    if (!ad) {
      return new Response(
        JSON.stringify({ error: "Ad not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const userId = userData.user.id;
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    const { data: isSuspended } = await supabase.rpc("is_user_suspended", { _user_id: userId });
    const isOwner = ad.user_id === userId;

    if ((!isOwner || isSuspended) && !isAdmin) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    const updatePayload: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (key in patch) {
        updatePayload[key] = patch[key];
      }
    }

    if ("price_min" in patch) {
      updatePayload.budget_min = patch.price_min;
    }
    if ("price_max" in patch) {
      updatePayload.budget_max = patch.price_max;
    }

    if (Object.keys(updatePayload).length > 0) {
      const { error: updateError } = await supabase
        .from("ads")
        .update(updatePayload)
        .eq("id", adId);

      if (updateError) {
        console.error("Failed to update ad:", updateError);
        return new Response(
          JSON.stringify({ error: updateError.message }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
        );
      }
    }

    if (Array.isArray(patch.language_ids)) {
      const { error: deleteLangError } = await supabase
        .from("ad_languages")
        .delete()
        .eq("ad_id", adId);
      if (deleteLangError) {
        console.error("Failed to update languages:", deleteLangError);
        return new Response(
          JSON.stringify({ error: deleteLangError.message }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
        );
      }

      if (patch.language_ids.length > 0) {
        const { error: insertLangError } = await supabase
          .from("ad_languages")
          .insert(
            patch.language_ids.map((language_id: string) => ({
              ad_id: adId,
              language_id,
            })),
          );
        if (insertLangError) {
          console.error("Failed to insert languages:", insertLangError);
          return new Response(
            JSON.stringify({ error: insertLangError.message }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
          );
        }
      }
    }

    if (Array.isArray(patch.image_urls)) {
      const { error: deleteImgError } = await supabase
        .from("ad_images")
        .delete()
        .eq("ad_id", adId);
      if (deleteImgError) {
        console.error("Failed to update images:", deleteImgError);
        return new Response(
          JSON.stringify({ error: deleteImgError.message }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
        );
      }

      if (patch.image_urls.length > 0) {
        const { error: insertImgError } = await supabase
          .from("ad_images")
          .insert(
            patch.image_urls.map((url: string, index: number) => ({
              ad_id: adId,
              url,
              is_primary: index === 0,
            })),
          );
        if (insertImgError) {
          console.error("Failed to insert images:", insertImgError);
          return new Response(
            JSON.stringify({ error: insertImgError.message }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
          );
        }
      }
    }

    const { data: updatedAd, error: fetchError } = await supabase
      .from("ads")
      .select("*")
      .eq("id", adId)
      .maybeSingle();

    if (fetchError) {
      console.error("Failed to fetch updated ad:", fetchError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch updated ad" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    return new Response(
      JSON.stringify({ data: updatedAd }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  } catch (error: any) {
    console.error("ads-update error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Unexpected error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }
};

serve(handler);
