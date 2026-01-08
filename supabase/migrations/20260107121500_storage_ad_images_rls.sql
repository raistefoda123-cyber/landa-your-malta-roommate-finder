-- Storage: enforce ad image path contract and ownership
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
  AND EXISTS (
    SELECT 1
    FROM public.ads
    WHERE id::text = (storage.foldername(name))[2]
      AND user_id = auth.uid()
  )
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
