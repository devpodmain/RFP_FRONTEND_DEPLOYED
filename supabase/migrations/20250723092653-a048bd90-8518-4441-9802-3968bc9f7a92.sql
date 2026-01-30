-- Create final_documents table
CREATE TABLE public.final_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  document_id BIGINT NOT NULL,
  final_pdf_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.final_documents ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own final documents" ON public.final_documents
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own final documents" ON public.final_documents
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own final documents" ON public.final_documents
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own final documents" ON public.final_documents
FOR DELETE USING (auth.uid() = user_id);

-- Add index for better query performance
CREATE INDEX idx_final_documents_document_id ON public.final_documents(document_id);
CREATE INDEX idx_final_documents_user_id ON public.final_documents(user_id);

-- Create storage bucket for final documents
INSERT INTO storage.buckets (id, name, public) VALUES ('final_documents', 'final_documents', true);

-- Create storage policies for final documents
CREATE POLICY "Users can view their own final documents" ON storage.objects
FOR SELECT USING (bucket_id = 'final_documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload their own final documents" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'final_documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own final documents" ON storage.objects
FOR UPDATE USING (bucket_id = 'final_documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own final documents" ON storage.objects
FOR DELETE USING (bucket_id = 'final_documents' AND auth.uid()::text = (storage.foldername(name))[1]);