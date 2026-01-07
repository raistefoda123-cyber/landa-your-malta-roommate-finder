-- Profiles: lock down PII and expose safe public view
DROP POLICY IF EXISTS "Anyone can view profiles" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles
FOR SELECT
USING (
  auth.uid() = id
  OR public.has_role(auth.uid(), 'admin')
);

CREATE OR REPLACE VIEW public.profiles_public AS
SELECT
  id,
  full_name,
  bio,
  avatar_url,
  created_at
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO anon, authenticated;

-- Ads: prevent suspended updates and protect lifecycle fields
DROP POLICY IF EXISTS "Users can update own ads" ON public.ads;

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

  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'archived' THEN
    RAISE EXCEPTION 'status changes are restricted';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_ads_lifecycle ON public.ads;
CREATE TRIGGER enforce_ads_lifecycle
BEFORE UPDATE ON public.ads
FOR EACH ROW
EXECUTE FUNCTION public.enforce_ads_lifecycle();

-- Storage: enforce user/ad scoping and image-only uploads
DROP POLICY IF EXISTS "Users can upload ad images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own ad images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own ad images" ON storage.objects;

CREATE POLICY "Users can upload ad images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'ad-images'
  AND auth.role() = 'authenticated'
  AND array_length(storage.foldername(name), 1) = 2
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND EXISTS (
    SELECT 1
    FROM public.ads
    WHERE id::text = (storage.foldername(name))[2]
      AND user_id = auth.uid()
  )
  AND (metadata->>'mimetype') IN ('image/jpeg', 'image/png', 'image/webp')
  AND (metadata->>'size')::int <= 5242880
);

CREATE POLICY "Users can update own ad images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'ad-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'ad-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete own ad images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'ad-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
