import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Info, CheckCircle2, AlertCircle, ArrowRight, Brain } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { apiClient } from '@/utils/api';
import { useFlowGuard } from '@/contexts/FlowGuardContext';
import { useAuth } from '@/contexts/AuthContext';

// Support both string and object formats from backend
interface DetailItem {
  field: string;
  why_needed: string;
  example: string;
}

interface GuideData {
  about_summary: string;
  known_details: (string | DetailItem)[];
  missing_details: (string | DetailItem)[];
  suggested_user_prompt: string;
}

interface InfoCheckpointProps {
  documentId: number;
  onContinue: () => void;
}

const InfoCheckpoint = ({ documentId, onContinue }: InfoCheckpointProps) => {
  const [guide, setGuide] = useState<GuideData | null>(null);
  const [userContext, setUserContext] = useState('');
  const [loadingGuide, setLoadingGuide] = useState(true);
  const [loadingContext, setLoadingContext] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error' | null>(null);
  const { toast } = useToast();
  const flowGuard = useFlowGuard();
  const { user } = useAuth();
  const getDraftKey = (id: number) => `preanswer_context_draft:${id}`;
  const getGuideKey = (id: number) => `preanswer_guide:${id}`;

  // Ensure RFP flow protection while in InfoCheckpoint
  useEffect(() => {
    flowGuard.enterFlow('rfp');
    
    return () => {
      // Don't exit flow here - let parent RfpWizard handle flow lifecycle
    };
  }, []);

  // Helper function to transform detail items to displayable strings
  const transformDetail = (detail: string | DetailItem): string => {
    if (typeof detail === 'string') {
      return detail;
    }
    
    // Handle object format: {field, why_needed, example}
    if (typeof detail === 'object' && detail.field) {
      return `${detail.field}: ${detail.why_needed}${detail.example ? ` (e.g., ${detail.example})` : ''}`;
    }
    
    // Fallback for unexpected formats
    return String(detail);
  };

  // Debounced save function
  const debouncedSave = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (text: string) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(async () => {
          if (text.trim()) {
            await saveContext(text);
          }
        }, 2000);
      };
    })(),
    [documentId]
  );

  const saveContext = async (contextText: string) => {
    try {
      setSaveStatus('saving');

      // If user is not authenticated, store a local draft and return
      if (!user) {
        localStorage.setItem(getDraftKey(documentId), contextText);
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus(null), 2000);
        return;
      }

      const { error } = await (supabase as any)
        .from('preanswer_context')
        .upsert({
          document_id: documentId,
          user_id: user.id,
          context_text: contextText
        }, {
          onConflict: 'document_id,user_id'
        });

      if (error) throw error;

      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (error) {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const loadGuide = async () => {
    try {
      setLoadingGuide(true);
      
      // Check cache first
      const cacheKey = getGuideKey(documentId);
      const cachedGuide = localStorage.getItem(cacheKey);
      
      if (cachedGuide) {
        setGuide(JSON.parse(cachedGuide));
        setLoadingGuide(false);
        return;
      }
      
      // Load guide data from backend
      const guideResponse = await apiClient.getPreanswerGuide(documentId.toString());
      if (guideResponse.success && guideResponse.data) {
        const guideData = guideResponse.data.guide;
        setGuide(guideData);
        
        // Cache the guide data
        localStorage.setItem(cacheKey, JSON.stringify(guideData));
      }
    } catch (error) {
      toast({
        title: "Failed to Load Guide",
        description: "Using fallback data. You can still provide additional context.",
        variant: "destructive",
      });
      
      // Fallback guide data
      const fallbackGuide = {
        about_summary: "Unable to generate summary. Please provide project details below.",
        known_details: [],
        missing_details: ["Project overview", "Key requirements", "Timeline"],
        suggested_user_prompt: "Please provide a brief project summary, key requirements, timeline, and any specific constraints or preferences."
      };
      setGuide(fallbackGuide);
    } finally {
      setLoadingGuide(false);
    }
  };

  const loadContext = async () => {
    try {
      setLoadingContext(true);
      
      // Load existing context from Supabase if authenticated
      if (user) {
        const { data: contextData } = await (supabase as any)
          .from('preanswer_context')
          .select('context_text')
          .eq('document_id', documentId)
          .eq('user_id', user.id)
          .maybeSingle();
        
        if (contextData?.context_text) {
          setUserContext(contextData.context_text);
        }
      } else {
        // If not authenticated, load any local draft
        const draft = localStorage.getItem(getDraftKey(documentId));
        if (draft) setUserContext(draft);
      }
    } catch (error) {
      // Error handled gracefully
    } finally {
      setLoadingContext(false);
    }
  };

  // Load guide data only once per document (independent of auth state)
  useEffect(() => {
    loadGuide();
  }, [documentId]);

  // Load context when auth state changes
  useEffect(() => {
    loadContext();
  }, [user, documentId]);

  // When user returns during the flow, sync any local draft to Supabase
  useEffect(() => {
    if (!user) return;
    const draftKey = getDraftKey(documentId);
    const draft = localStorage.getItem(draftKey);
    if (draft) {
      (async () => {
        await saveContext(draft);
        localStorage.removeItem(draftKey);
      })();
    }
  }, [user, documentId]);

  const handleContextChange = (value: string) => {
    setUserContext(value);
    debouncedSave(value);
  };

  const handleContinue = async () => {
    // Save final context before continuing
    if (userContext.trim()) {
      setSaving(true);
      await saveContext(userContext);
      setSaving(false);
    }
    
    toast({
      title: "Context Saved",
      description: "Additional context has been saved for better answer generation.",
    });
    
    onContinue();
  };

  if (loadingGuide) {
    return (
      <Card className="border-0 shadow-xl">
        <CardContent className="py-12">
          <div className="flex flex-col items-center space-y-6">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-lg text-muted-foreground">Analyzing your RFP...</p>
            <p className="text-sm text-muted-foreground mt-2">This may take several minutes - please be patient</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-2xl">
            <Info className="h-8 w-8 text-primary" />
            RFP Information Checkpoint
          </CardTitle>
          <p className="text-muted-foreground">
            Review what we know about your RFP and provide additional context for better answer generation.
          </p>
        </CardHeader>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6 h-[600px]">
        {/* Left Panel - Guide Information */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Brain className="h-5 w-5 text-primary" />
              RFP Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 overflow-y-auto max-h-[500px]">
            {/* About Summary */}
            <div className="space-y-3">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <Info className="h-4 w-4" />
                What this RFP is about
              </h4>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  {guide?.about_summary || "Analyzing RFP content..."}
                </p>
              </div>
            </div>

            {/* Known Details */}
            <div className="space-y-3">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                Information we already have
              </h4>
              <div className="space-y-2">
                {guide?.known_details && guide.known_details.length > 0 ? (
                  guide.known_details.map((detail, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-3 w-3 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{transformDetail(detail)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No existing details found from your profile.
                  </p>
                )}
              </div>
            </div>

            {/* Missing Details */}
            <div className="space-y-3">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                Additional information needed
              </h4>
              <div className="space-y-2">
                {guide?.missing_details && guide.missing_details.length > 0 ? (
                  guide.missing_details.map((detail, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm">
                      <AlertCircle className="h-3 w-3 text-amber-600 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{transformDetail(detail)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No additional information required.
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Panel - User Input */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg">Provide Additional Context</CardTitle>
            <div className="flex items-center gap-2">
              {saveStatus === 'saved' && (
                <div className="flex items-center gap-1 text-green-600 text-xs">
                  <CheckCircle2 className="h-3 w-3" />
                  Auto-saved
                </div>
              )}
              {saveStatus === 'saving' && (
                <div className="flex items-center gap-1 text-primary text-xs">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving...
                </div>
              )}
              {saveStatus === 'error' && (
                <div className="flex items-center gap-1 text-destructive text-xs">
                  <AlertCircle className="h-3 w-3" />
                  Save failed
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex flex-col h-[500px]">
            {loadingContext ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="flex flex-col items-center space-y-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Loading context...</p>
                </div>
              </div>
            ) : (
              <Textarea
                value={userContext}
                onChange={(e) => handleContextChange(e.target.value)}
                placeholder={guide?.suggested_user_prompt || "Add any additional project details, requirements, constraints, or preferences that would help generate better RFP responses..."}
                className="flex-1 resize-none min-h-[380px] text-sm leading-relaxed"
              />
            )}
            
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-xs text-muted-foreground">
                {userContext.length} characters • Auto-saves as you type
              </p>
              
              <Button 
                onClick={handleContinue}
                disabled={saving}
                size="lg"
                className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    Continue to Generate Answers
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default InfoCheckpoint;