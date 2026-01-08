-- Storage: use definer function for ad image ownership check
CREATE OR REPLACE FUNCTION public.can_upload_ad_image(_ad_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.ads
    WHERE id = _ad_id
      AND user_id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION public.can_upload_ad_image(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_upload_ad_image(uuid) TO authenticated;

DROP POLICY IF EXISTS "Users can upload ad images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own ad images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own ad images" ON storage.objects;

CREATE POLICY "Users can upload ad images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'ad-images'
  AND auth.role() = 'authenticated'
  AND array_length(storage.foldername(name), 1) = 3
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND public.can_upload_ad_image((storage.foldername(name))[2]::uuid)
);

CREATE POLICY "Users can update own ad images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'ad-images'
  AND array_length(storage.foldername(name), 1) = 3
  AND auth.uid()::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'ad-images'
  AND array_length(storage.foldername(name), 1) = 3
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete own ad images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'ad-images'
  AND array_length(storage.foldername(name), 1) = 3
  AND auth.uid()::text = (storage.foldername(name))[1]
);
