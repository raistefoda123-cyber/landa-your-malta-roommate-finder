-- Ads: owner permissions, lifecycle enforcement, and ad-scoped WhatsApp
ALTER TABLE public.ads
ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;

-- Backfill from profile when ad opts into WhatsApp visibility
UPDATE public.ads a
SET whatsapp_number = p.whatsapp_number
FROM public.profiles p
WHERE a.user_id = p.id
  AND a.whatsapp_visible = true
  AND a.whatsapp_number IS NULL
  AND p.whatsapp_number IS NOT NULL;

-- RLS: explicit owner policies with suspension guard
DROP POLICY IF EXISTS "Users can create ads" ON public.ads;
DROP POLICY IF EXISTS "Users can update own ads" ON public.ads;
DROP POLICY IF EXISTS "Users can delete own ads" ON public.ads;

CREATE POLICY "Users can create ads" ON public.ads
FOR INSERT
WITH CHECK (
  (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()))
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Users can update own ads" ON public.ads
FOR UPDATE
USING (
  (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()))
  OR public.has_role(auth.uid(), 'admin')
)
WITH CHECK (
  (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()))
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Users can delete own ads" ON public.ads
FOR DELETE
USING (
  (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()))
  OR public.has_role(auth.uid(), 'admin')
);

-- Lifecycle enforcement: restrict server-controlled fields only
CREATE OR REPLACE FUNCTION public.enforce_ads_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin')
     OR auth.role() = 'service_role'
     OR current_user = 'postgres' THEN
    RETURN NEW;
  END IF;

  IF NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
    RAISE EXCEPTION 'expires_at is managed server-side';
  END IF;

  IF NEW.reminder_sent_3_days IS DISTINCT FROM OLD.reminder_sent_3_days
     OR NEW.reminder_sent_1_day IS DISTINCT FROM OLD.reminder_sent_1_day THEN
    RAISE EXCEPTION 'reminder flags are managed server-side';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status <> 'archived' THEN
    RAISE EXCEPTION 'status changes are restricted';
  END IF;

  RETURN NEW;
END;
$$;

-- Archive RPC: owners only, blocked for suspended users
CREATE OR REPLACE FUNCTION public.archive_ad(_ad_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.ads
  SET status = 'archived'
  WHERE id = _ad_id
    AND (
      (user_id = auth.uid() AND NOT public.is_user_suspended(auth.uid()))
      OR public.has_role(auth.uid(), 'admin')
    );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ad not found or unauthorized';
  END IF;
END;
$$;
