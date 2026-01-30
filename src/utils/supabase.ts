import { supabase } from '@/integrations/supabase/client';

/**
 * Generate a signed URL for a final document stored in Supabase Storage
 * @param finalDocumentId - The ID from the final_documents table
 * @param expiresIn - Expiration time in seconds (default: 15 minutes)
 * @returns Promise<string> - The signed URL
 */
export async function getFinalDocumentSignedUrl(
  finalDocumentId: string, 
  expiresIn: number = 900 // 15 minutes default
): Promise<string> {
  try {
    // Get the document details from the database
    const { data: document, error: dbError } = await supabase
      .from('final_documents')
      .select('final_pdf_url')
      .eq('id', finalDocumentId)
      .single();

    if (dbError || !document) {
      throw new Error(`Failed to find document: ${dbError?.message}`);
    }

    // Extract the file path from the full URL
    // final_pdf_url should be just the path without bucket prefix
    let storagePath = document.final_pdf_url;
    
    // Remove bucket name if it's already included in the path
    if (storagePath.startsWith('final_documents/')) {
      storagePath = storagePath.replace('final_documents/', '');
    }
    
    console.log('🔗 Creating signed URL for path:', storagePath);
    
    // Generate signed URL
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('final_documents')
      .createSignedUrl(storagePath, expiresIn);

    if (signedUrlError) {
      throw new Error(`Failed to create signed URL: ${signedUrlError.message}`);
    }

    console.log('✅ Signed URL generated successfully');
    return signedUrlData.signedUrl;
  } catch (error) {
    console.error('Error generating signed URL:', error);
    throw error;
  }
}

/**
 * Generate a signed URL for an original document stored in Supabase Storage
 * @param documentId - The ID from the documents table
 * @param expiresIn - Expiration time in seconds (default: 15 minutes)
 * @returns Promise<string> - The signed URL
 */
export async function getDocumentSignedUrl(
  documentId: string | number, 
  expiresIn: number = 900 // 15 minutes default
): Promise<string> {
  try {
    // Get the document details from the database
    const { data: document, error: dbError } = await supabase
      .from('documents')
      .select('file_url')
      .eq('id', typeof documentId === 'string' ? parseInt(documentId) : documentId)
      .single();

    if (dbError || !document) {
      throw new Error(`Failed to find document: ${dbError?.message}`);
    }

    // Extract the file path from the full URL
    let storagePath = document.file_url;
    
    // Remove bucket name if it's already included in the path
    if (storagePath.startsWith('documents/')) {
      storagePath = storagePath.replace('documents/', '');
    }
    
    console.log('🔗 Creating signed URL for original document path:', storagePath);
    
    // Generate signed URL for documents bucket
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('documents')
      .createSignedUrl(storagePath, expiresIn);

    if (signedUrlError) {
      throw new Error(`Failed to create signed URL: ${signedUrlError.message}`);
    }

    console.log('✅ Signed URL generated successfully for original document');
    return signedUrlData.signedUrl;
  } catch (error) {
    console.error('Error generating signed URL for original document:', error);
    throw error;
  }
}

/**
 * Generate a signed URL from a storage path with bucket detection
 * @param storagePath - The storage path (e.g., "user_id/file.pdf")
 * @param bucketName - The bucket name ('documents' or 'final_documents')
 * @param expiresIn - Expiration time in seconds
 * @returns Promise<string> - The signed URL
 */
export async function createSignedUrlFromPath(
  storagePath: string, 
  bucketName: string = 'final_documents',
  expiresIn: number = 86400 // 24 hours for emails
): Promise<string> {
  try {
    // Remove bucket name if it's already included in the path
    let cleanPath = storagePath;
    if (cleanPath.startsWith(`${bucketName}/`)) {
      cleanPath = cleanPath.replace(`${bucketName}/`, '');
    }
    
    console.log(`🔗 Creating signed URL from path: ${cleanPath} in bucket: ${bucketName}`);
    
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(cleanPath, expiresIn);

    if (error) {
      throw new Error(`Failed to create signed URL: ${error.message}`);
    }

    return data.signedUrl;
  } catch (error) {
    console.error('Error creating signed URL from path:', error);
    throw error;
  }
}