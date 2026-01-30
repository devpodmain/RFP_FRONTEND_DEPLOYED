-- Create function to cleanup intermediate data after final document generation
CREATE OR REPLACE FUNCTION public.cleanup_intermediate_data(document_id_param bigint)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    questions_deleted integer := 0;
    answers_deleted integer := 0;
    document_deleted integer := 0;
BEGIN
    -- Delete all answers related to this document
    DELETE FROM public.answers 
    WHERE document_id = document_id_param;
    
    GET DIAGNOSTICS answers_deleted = ROW_COUNT;
    
    -- Delete all questions related to this document
    DELETE FROM public.questions 
    WHERE document_id = document_id_param;
    
    GET DIAGNOSTICS questions_deleted = ROW_COUNT;
    
    -- Delete the original document record (keeping storage file for now)
    DELETE FROM public.documents 
    WHERE id = document_id_param;
    
    GET DIAGNOSTICS document_deleted = ROW_COUNT;
    
    -- Log the cleanup activity
    RAISE LOG 'Cleaned up intermediate data for document %: % questions, % answers, % document deleted', 
        document_id_param, questions_deleted, answers_deleted, document_deleted;
    
    RETURN TRUE;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE LOG 'Error cleaning up intermediate data for document %: %', document_id_param, SQLERRM;
        RETURN FALSE;
END;
$function$;