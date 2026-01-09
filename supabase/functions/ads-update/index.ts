import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function safeMsg(err: unknown): string {
  if (err instanceof Error) return err.message;
  try {
    return JSON.stringify(err);
  } catch {
    return "Unexpected error";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  const payload = parts[1];
  const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  try {
    const json = atob(padded);
    const data = JSON.parse(json);
    return isRecord(data) ? data : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  console.log("ads-update reached", { method: req.method });
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  try {
    const supabaseUrl =
      Deno.env.get("PROJECT_SUPABASE_URL") ?? Deno.env.get("SUPABASE_URL");
    if (!supabaseUrl) {
      return json(500, { error: "Missing PROJECT_SUPABASE_URL or SUPABASE_URL" });
    }

    // 🔑 Use the publishable key sent by the client
    const apiKey = req.headers.get("apikey") ?? "";
    const anonKey =
      Deno.env.get("PROJECT_ANON_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const authHeader = req.headers.get("authorization") ?? "";
    const hasBearer = authHeader.toLowerCase().startsWith("bearer ");
    const token = hasBearer ? authHeader.slice(7).trim() : "";
    const requestId = req.headers.get("x-request-id")
      ?? req.headers.get("x-supabase-request-id")
      ?? req.headers.get("cf-ray")
      ?? "";


    if (!apiKey && !anonKey) return json(401, { error: "Missing apikey header" });
    if (!token) return json(401, { error: "Missing Authorization header" });

    const supabaseAuthKey = anonKey || apiKey;
    const supabaseAuth = createClient(supabaseUrl, supabaseAuthKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return json(401, { error: "Invalid JWT", details: userError?.message });
    }

    const userId = user.id;
    const jwtRole = user.role ?? null;

    console.log(
      JSON.stringify({
        fn: "ads-update",
        requestId,
        hasApiKey: Boolean(apiKey),
        apiKeyPrefix: apiKey ? apiKey.slice(0, 10) : null,
        apiKeyLength: apiKey.length,
        hasAuth: Boolean(authHeader),
        hasBearer,
        authHeaderLength: authHeader.length,
        tokenLength: token.length,
        jwtUserIdPresent: Boolean(userId),
        jwtRole,
      }),
    );

    // 👤 User-scoped client (RLS applies)
    const supabaseKey = anonKey || apiKey;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const body = (await req.json().catch(() => null)) as unknown;
    if (!body || typeof body !== "object") {
      return json(400, { error: "Invalid JSON body" });
    }

    const { adId, patch } = body as { adId?: unknown; patch?: unknown };

    if (!adId || typeof adId !== "string") {
      return json(400, { error: "adId is required" });
    }

    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      return json(400, { error: "patch payload is required" });
    }

    for (const key of Object.keys(patch)) {
      if (forbiddenFields.has(key)) {
        return json(400, { error: `Field '${key}' cannot be updated` });
      }
    }

    const { data: ad, error: adError } = await supabase
      .from("ads")
      .select("id, user_id")
      .eq("id", adId)
      .maybeSingle();

    if (adError) return json(500, { error: "Failed to fetch ad" });
    if (!ad) return json(404, { error: "Ad not found" });

    const { data: isAdminData } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });

    const { data: isSuspendedData } = await supabase.rpc("is_user_suspended", {
      _user_id: userId,
    });

    const isAdmin = Boolean(isAdminData);
    const isSuspended = Boolean(isSuspendedData);
    const isOwner = ad.user_id === userId;

    if ((!isOwner || isSuspended) && !isAdmin) {
      return json(403, { error: "Unauthorized" });
    }

    const updatePayload: Record<string, unknown> = {};
    const patchObj = patch as Record<string, unknown>;

    for (const key of allowedFields) {
      if (key in patchObj) updatePayload[key] = patchObj[key];
    }

    // Backward compatibility
    if ("price_min" in patchObj) updatePayload.budget_min = patchObj.price_min;
    if ("price_max" in patchObj) updatePayload.budget_max = patchObj.price_max;

    if (Object.keys(updatePayload).length > 0) {
      const { error: updateError } = await supabase
        .from("ads")
        .update(updatePayload)
        .eq("id", adId);

      if (updateError) return json(400, { error: updateError.message });
    }

    // Languages
    if (Array.isArray(patchObj.language_ids)) {
      await supabase.from("ad_languages").delete().eq("ad_id", adId);

      if (patchObj.language_ids.length > 0) {
        const rows = patchObj.language_ids.map((language_id: unknown) => ({
          ad_id: adId,
          language_id,
        }));
        await supabase.from("ad_languages").insert(rows);
      }
    }

    // Images
    if (Array.isArray(patchObj.image_urls)) {
      await supabase.from("ad_images").delete().eq("ad_id", adId);

      if (patchObj.image_urls.length > 0) {
        const rows = patchObj.image_urls.map((url: unknown, index: number) => ({
          ad_id: adId,
          url,
          is_primary: index === 0,
        }));
        await supabase.from("ad_images").insert(rows);
      }
    }

    const { data: updatedAd } = await supabase
      .from("ads")
      .select("*")
      .eq("id", adId)
      .maybeSingle();

    return json(200, { data: updatedAd });
  } catch (err: unknown) {
    console.error("ads-update error:", err);
    return json(500, { error: safeMsg(err) });
  }
});
