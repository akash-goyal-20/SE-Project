-- Create storage bucket for complaint images
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-images', 'complaint-images', true);

-- RLS policy: Allow authenticated users to upload their own images
CREATE POLICY "Users can upload complaint images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'complaint-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- RLS policy: Allow authenticated users to update their own images
CREATE POLICY "Users can update their own images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'complaint-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- RLS policy: Allow authenticated users to delete their own images
CREATE POLICY "Users can delete their own images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'complaint-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- RLS policy: Anyone can view complaint images (public bucket)
CREATE POLICY "Anyone can view complaint images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'complaint-images');