-- Update cleanup function to include preanswer_context table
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
    
    -- Delete all preanswer context related to this document
    DELETE FROM public.preanswer_context 
    WHERE document_id = document_id_param::text;
    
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