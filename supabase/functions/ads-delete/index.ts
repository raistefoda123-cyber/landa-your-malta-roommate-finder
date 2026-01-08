import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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

    const { adId } = await req.json();
    if (!adId || typeof adId !== "string") {
      return new Response(
        JSON.stringify({ error: "adId is required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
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

    const storagePrefix = `${ad.user_id}/${adId}`;
    try {
      const storagePaths: string[] = [];
      const pageSize = 100;
      let offset = 0;
      while (true) {
        const { data, error } = await supabase.storage
          .from("ad-images")
          .list(storagePrefix, { limit: pageSize, offset });
        if (error) throw error;
        if (!data || data.length === 0) break;
        data.forEach((item) => {
          if (item?.name) {
            storagePaths.push(`${storagePrefix}/${item.name}`);
          }
        });
        if (data.length < pageSize) break;
        offset += data.length;
      }

      if (storagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("ad-images")
          .remove(storagePaths);
        if (storageError) {
          console.error("Storage cleanup warning:", storageError);
        }
      }
    } catch (storageError) {
      console.error("Storage cleanup failed:", storageError);
    }

    const { error: deleteError } = await supabase
      .from("ads")
      .delete()
      .eq("id", adId);

    if (deleteError) {
      console.error("Failed to delete ad:", deleteError);
      return new Response(
        JSON.stringify({ error: deleteError.message }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  } catch (error: any) {
    console.error("ads-delete error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Unexpected error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }
};

serve(handler);
