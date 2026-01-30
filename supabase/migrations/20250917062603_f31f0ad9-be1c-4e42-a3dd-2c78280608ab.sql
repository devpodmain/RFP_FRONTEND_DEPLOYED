-- Drop existing preanswer_context table and recreate with correct schema
DROP TABLE IF EXISTS public.preanswer_context;

-- Create preanswer_context table with document_id as bigint to match documents.id
CREATE TABLE public.preanswer_context (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id BIGINT NOT NULL,  -- Changed from UUID to BIGINT to match documents.id
  user_id UUID NOT NULL,
  context_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create unique index on (document_id, user_id) to prevent duplicates
CREATE UNIQUE INDEX preanswer_context_doc_user_uidx 
ON public.preanswer_context(document_id, user_id);

-- Enable Row Level Security
ALTER TABLE public.preanswer_context ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "own rows read" ON public.preanswer_context
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "own rows write" ON public.preanswer_context
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own rows update" ON public.preanswer_context
FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own rows delete" ON public.preanswer_context
FOR DELETE USING (auth.uid() = user_id);

-- Create trigger for automatic updated_at timestamp
CREATE TRIGGER update_preanswer_context_updated_at
BEFORE UPDATE ON public.preanswer_context
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Update cleanup_intermediate_data function to handle bigint document_id correctly
CREATE OR REPLACE FUNCTION public.cleanup_intermediate_data(document_id_param bigint)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    questions_deleted integer := 0;
    answers_deleted integer := 0;
    context_deleted integer := 0;
BEGIN
    -- Delete all answers related to this document
    DELETE FROM public.answers 
    WHERE document_id = document_id_param;
    
    GET DIAGNOSTICS answers_deleted = ROW_COUNT;
    
    -- Delete all questions related to this document
    DELETE FROM public.questions 
    WHERE document_id = document_id_param;
    
    GET DIAGNOSTICS questions_deleted = ROW_COUNT;
    
    -- Delete all preanswer context related to this document (now using bigint comparison)
    DELETE FROM public.preanswer_context 
    WHERE document_id = document_id_param;
    
    GET DIAGNOSTICS context_deleted = ROW_COUNT;
    
    -- NOTE: We no longer delete the original document record
    -- This allows users to view their uploaded documents and prevents 406/404 errors
    
    -- Log the cleanup activity
    RAISE LOG 'Cleaned up intermediate data for document %: % questions, % answers, % context entries deleted (original document preserved)', 
        document_id_param, questions_deleted, answers_deleted, context_deleted;
    
    RETURN TRUE;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE LOG 'Error cleaning up intermediate data for document %: %', document_id_param, SQLERRM;
        RETURN FALSE;
END;
$function$;