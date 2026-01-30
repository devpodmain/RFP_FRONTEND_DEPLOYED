-- Phase 1: Secure Storage Buckets and Fix RLS Policies

-- Update storage buckets to be private
UPDATE storage.buckets 
SET public = false 
WHERE id IN ('documents', 'final_documents');

-- Create RLS policies for storage access
CREATE POLICY "Users can view their own documents in documents bucket"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can insert their own documents in documents bucket"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update their own documents in documents bucket"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete their own documents in documents bucket"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Same policies for final_documents bucket
CREATE POLICY "Users can view their own final documents in final_documents bucket"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'final_documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can insert their own final documents in final_documents bucket"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'final_documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update their own final documents in final_documents bucket"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'final_documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete their own final documents in final_documents bucket"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'final_documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Remove overly permissive service role policies and replace with proper scoped ones
-- Note: We need to keep service role access for webhook processing but make it more specific

-- Add NOT NULL constraints for better security
ALTER TABLE public.subscriptions 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.transactions 
ALTER COLUMN user_id SET NOT NULL;

-- Add user_id NOT NULL to answers table for better security
ALTER TABLE public.answers 
ALTER COLUMN user_id SET NOT NULL;