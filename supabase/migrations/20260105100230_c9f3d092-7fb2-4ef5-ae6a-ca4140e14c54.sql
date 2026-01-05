-- Create storage bucket for ad images
INSERT INTO storage.buckets (id, name, public)
VALUES ('ad-images', 'ad-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to view ad images (public bucket)
CREATE POLICY "Anyone can view ad images"
ON storage.objects FOR SELECT
USING (bucket_id = 'ad-images');

-- Allow authenticated users to upload to their own folder
CREATE POLICY "Users can upload ad images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'ad-images' 
  AND auth.role() = 'authenticated'
);

-- Allow users to update their own uploads
CREATE POLICY "Users can update own ad images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'ad-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own uploads  
CREATE POLICY "Users can delete own ad images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'ad-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);