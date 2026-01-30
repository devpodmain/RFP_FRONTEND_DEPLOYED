
// API Configuration with fallback support
const PRIMARY_API_URL = import.meta.env.VITE_API_BASE_URL || "https://api.propease.ai"; // VM backend
const FALLBACK_API_URL = "http://127.0.0.1:8000";   // Local backend
const REQUEST_TIMEOUT = 60000; // 60 seconds for AI operations (extraction/generation take time)

// Cache which backend is currently working
let workingBackend: string | null = null;

const getEndpoints = (baseUrl: string) => ({
  register: `${baseUrl}/auth/register`,
  login: `${baseUrl}/auth/login`,
  uploadDocument: `${baseUrl}/documents/upload`,
  extractQuestions: (docId: string) =>
    `${baseUrl}/extract/documents/${docId}/extract`,
  generateAnswers: (docId: string) =>
    `${baseUrl}/answers/generate/${docId}`,
  finalizeUpload: `${baseUrl}/finalize/upload`,
  getMe: `${baseUrl}/auth/me`,
  listDocuments: `${baseUrl}/documents`,
  preanswerGuide: (docId: string) =>
    `${baseUrl}/preanswer/guide`
});

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name?: string;
  };
}

export interface RegisterData {
  email: string;
  password: string;
  name?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface UploadResponse {
  document_id: string;
  filename: string;
  url: string;
  message: string;
}

export interface ExtractedQuestion {
  id: string;
  question: string;
  section?: string;
  context?: string;
  hash?: string;
}

export interface ExtractResponse {
  status: string;
  message: string;
  document_id: number;
  inserted_count: number;
  total_detected: number;
  questions?: ExtractedQuestion[];
  total_questions?: number;
}

export interface GeneratedAnswer {
  question_id: string;
  answer: string;
}

export interface AnswerGenerationResponse {
  answers: GeneratedAnswer[];
  document_id: string;
  total_answers: number;
}

export interface FinalizePayload {
  document_id: number;                     // required
  document_type: "pdf" | "docx";           // required (we produce PDF right now)
  edited_answers: Record<string, string>;  // required: { "<question_id>": "final answer" }

  // optional theming / layout
  brand_hex?: string;          // hex color like "#0A66C2" (default "#0A66C2")
  add_cover?: boolean;         // default true
  title_text?: string;         // default "Project Proposal"
  subtitle_text?: string;      // default "Generated responses for your RFP"

  // optional logo (NO storage): base64 string or data URL, PNG or JPG
  client_logo_base64?: string; // e.g. "data:image/png;base64,iVBORw0K..." or just "iVBORw0K..."
}

export interface FinalizeUploadResponse {
  status: string;
  final_document_url: string;
}

export interface MeResponse {
  id: string;
  email: string;
}

export interface ListDocumentsResponse {
  documents: any[];
}

export interface PreanswerGuideResponse {
  document_id: number;
  guide: {
    about_summary: string;
    known_details: string[];
    missing_details: string[];
    suggested_user_prompt: string;
  };
}

class ApiClient {
  // Check if an error should trigger fallback (infrastructure failures, not user errors)
  private shouldTriggerFallback(error: any): boolean {
    if (!error) return false;
    
    // Network errors, timeouts, connection issues
    if (error.name === 'TypeError' || error.name === 'AbortError') return true;
    
    // Server errors (5xx) should trigger fallback
    if (error.status >= 500) return true;
    
    // Don't fallback on user/auth errors (4xx)
    return false;
  }

  // Make request with automatic fallback
  private async makeRequestWithFallback(
    endpoint: (baseUrl: string) => string, 
    options: RequestInit,
    customTimeout?: number
  ): Promise<Response> {
    const timeout = customTimeout !== undefined ? customTimeout : REQUEST_TIMEOUT;
    
    const makeRequest = async (baseUrl: string): Promise<Response> => {
      const controller = new AbortController();
      let timeoutId: NodeJS.Timeout | undefined;
      
      // Only set up timeout if it's greater than 0
      if (timeout > 0) {
        timeoutId = setTimeout(() => controller.abort(), timeout);
      }
      
      try {
        const requestOptions = { ...options, signal: controller.signal };
        const response = await fetch(endpoint(baseUrl), requestOptions);
        
        if (timeoutId) clearTimeout(timeoutId);
        return response;
      } catch (error) {
        if (timeoutId) clearTimeout(timeoutId);
        throw error;
      }
    };
    
    // Try cached working backend first
    if (workingBackend) {
      try {
        console.log(`🎯 Using cached backend: ${workingBackend}`);
        const response = await makeRequest(workingBackend);
        
        if (response.ok || !this.shouldTriggerFallback({ status: response.status })) {
          return response;
        }
        
        // If failed with server error, clear cache and try fallback
        console.warn(`⚠️ Cached backend failed: ${response.status}`);
        workingBackend = null;
      } catch (error) {
        console.warn(`⚠️ Cached backend error:`, error);
        workingBackend = null;
      }
    }
    
    // Try primary backend
    try {
      console.log(`🚀 Trying primary backend: ${PRIMARY_API_URL}`);
      const response = await makeRequest(PRIMARY_API_URL);
      
      if (response.ok || !this.shouldTriggerFallback({ status: response.status })) {
        workingBackend = PRIMARY_API_URL;
        console.log(`✅ Primary backend working`);
        return response;
      }
      
      console.warn(`⚠️ Primary backend failed: ${response.status}`);
    } catch (error) {
      console.warn(`⚠️ Primary backend error:`, error);
      
      if (!this.shouldTriggerFallback(error)) {
        throw error;
      }
    }
    
    // Only try local backend fallback in development environment
    if (process.env.NODE_ENV === 'development' || window.location.hostname === 'localhost') {
      try {
        console.log(`🔄 Falling back to local backend: ${FALLBACK_API_URL}`);
        const response = await makeRequest(FALLBACK_API_URL);
        
        workingBackend = FALLBACK_API_URL;
        console.log(`✅ Fallback backend working`);
        return response;
      } catch (error) {
        console.error(`❌ Local backend also failed:`, error);
      }
    }
    
    // If we reach here, all backends failed
    console.error(`❌ All backends failed - primary backend is unreachable`);
    throw new Error('Backend service is temporarily unavailable. Please try again later.');
  }
  private async getAuthHeaders(): Promise<HeadersInit> {
    // Try to get token from localStorage first (faster)
    let accessToken = localStorage.getItem('access_token');
    
    // If no token in localStorage, try Supabase session
    if (!accessToken) {
      const { supabase } = await import('@/integrations/supabase/client');
      const { data: { session } } = await supabase.auth.getSession();
      accessToken = session?.access_token;
      
      // Store token for future use
      if (accessToken) {
        localStorage.setItem('access_token', accessToken);
        localStorage.setItem('user_id', session.user.id);
      }
    }
    
    console.log('🔍 Access token exists:', !!accessToken);
    console.log('🔍 Access token preview:', accessToken ? `${accessToken.substring(0, 20)}...` : 'No token');
    
    if (!accessToken) {
      console.error('❌ No access token found');
      throw new Error('Authentication required - no access token found');
    }
    
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    };
  }

  private async getFormHeaders(): Promise<HeadersInit> {
    // Try to get token from localStorage first (faster)
    let accessToken = localStorage.getItem('access_token');
    
    // If no token in localStorage, try Supabase session
    if (!accessToken) {
      const { supabase } = await import('@/integrations/supabase/client');
      const { data: { session } } = await supabase.auth.getSession();
      accessToken = session?.access_token;
      
      // Store token for future use
      if (accessToken) {
        localStorage.setItem('access_token', accessToken);
        localStorage.setItem('user_id', session.user.id);
      }
    }
    
    if (!accessToken) {
      console.error('❌ No access token found for form upload');
      throw new Error('Authentication required - no access token found');
    }
    
    return {
      'Authorization': `Bearer ${accessToken}`,
    };
  }

  async register(data: RegisterData): Promise<ApiResponse<LoginResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).register,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Registration failed');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Registration failed' 
      };
    }
  }

  async login(data: LoginData): Promise<ApiResponse<LoginResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).login,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Login failed');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Login failed' 
      };
    }
  }

  async uploadDocument(file: File): Promise<ApiResponse<UploadResponse>> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const headers = await this.getFormHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).uploadDocument,
        {
          method: 'POST',
          headers,
          body: formData,
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Upload failed');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('Upload error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Upload failed' 
      };
    }
  }

  async extractQuestions(docId: string): Promise<ApiResponse<ExtractResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).extractQuestions(docId),
        {
          method: 'POST',
          headers,
        },
        0 // No timeout for extraction - AI processing can take several minutes
      );

      console.log('📡 Response status:', response.status, response.statusText);
      console.log('📡 Response ok:', response.ok);

      const result = await response.json();
      console.log('✅ Extraction JSON result:', result);
      
      if (!response.ok) {
        throw new Error(result.message || 'Question extraction failed');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('❌ Question extraction error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Question extraction failed' 
      };
    }
  }

  async generateAnswers(docId: string): Promise<ApiResponse<AnswerGenerationResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).generateAnswers(docId),
        {
          method: 'POST',
          headers,
        },
        0 // No timeout for answer generation - this can take several minutes
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Answer generation failed');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('Answer generation error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Answer generation failed' 
      };
    }
  }

  async finalizeUpload(payload: FinalizePayload): Promise<ApiResponse<FinalizeUploadResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).finalizeUpload,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        },
        0 // No timeout for finalization - AI processing can take several minutes
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Finalization failed');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('Finalization error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Finalization failed' 
      };
    }
  }

  async getMe(): Promise<ApiResponse<MeResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).getMe,
        {
          method: 'GET',
          headers,
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to get user info');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('Get user info error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get user info' 
      };
    }
  }

  async listDocuments(): Promise<ApiResponse<ListDocumentsResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).listDocuments,
        {
          method: 'GET',
          headers,
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to list documents');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('List documents error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to list documents' 
      };
    }
  }

  async getPreanswerGuide(docId: string): Promise<ApiResponse<PreanswerGuideResponse>> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.makeRequestWithFallback(
        (baseUrl) => getEndpoints(baseUrl).preanswerGuide(docId),
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ document_id: parseInt(docId) }),
        },
        0 // No timeout for guide generation - AI processing can take several minutes
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to get preanswer guide');
      }

      return { success: true, data: result };
    } catch (error) {
      console.error('Preanswer guide error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get preanswer guide' 
      };
    }
  }
}

export const apiClient = new ApiClient();
