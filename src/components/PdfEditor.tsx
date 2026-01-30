import React, { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Loader2, Save, FileText, Edit3, Upload, X, Palette } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { apiClient, FinalizePayload } from '@/utils/api';
import { getDocumentSignedUrl } from '@/utils/supabase';

interface Question {
  id: number;
  question: string;
  section?: string;
  context?: string;
  hash?: string;
  answer?: string;
}

interface Answer {
  id: number;
  question_id: number;
  answer: string;
  user_id: string;
  document_id: number;
}

interface PdfEditorProps {
  documentId: string;
  onComplete: () => void;
}

export const PdfEditor: React.FC<PdfEditorProps> = ({ documentId, onComplete }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [editedAnswers, setEditedAnswers] = useState<Record<number, string>>({});
  const [originalPdfUrl, setOriginalPdfUrl] = useState<string>('');
  const [originalPdfSignedUrl, setOriginalPdfSignedUrl] = useState<string>('');
  
  // Customization options state
  const [brandHex, setBrandHex] = useState<string>('#0A66C2');
  const [addCover, setAddCover] = useState<boolean>(true);
  const [titleText, setTitleText] = useState<string>('Project Proposal');
  const [subtitleText, setSubtitleText] = useState<string>('Generated responses for your RFP');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [logoBase64, setLogoBase64] = useState<string>('');
  const [showCustomization, setShowCustomization] = useState<boolean>(true);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    const initializeData = async () => {
      // Check auth session before loading data
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Authentication Required",
          description: "Please log in to access this feature.",
          variant: "destructive",
        });
        return;
      }
      
      await loadQuestionsAndAnswers();
    };
    
    initializeData();
  }, [documentId]);

  const loadQuestionsAndAnswers = async () => {
    try {
      setLoading(true);
      
      // Get the original document URL with better error handling
      const { data: document, error: docError } = await supabase
        .from('documents')
        .select('file_url')
        .eq('id', parseInt(documentId))
        .maybeSingle(); // Use maybeSingle to handle case where document might be missing

      if (docError) {
        console.error('Error fetching document:', docError);
      }
      
      // Set original PDF URL if document exists and generate signed URL
      setOriginalPdfUrl(document?.file_url || '');
      
      // Generate signed URL for original document if it exists
      if (document?.file_url) {
        try {
          const signedUrl = await getDocumentSignedUrl(documentId);
          setOriginalPdfSignedUrl(signedUrl);
        } catch (error) {
          console.error('Error generating signed URL for original document:', error);
          // Don't fail the entire load if signed URL generation fails
        }
      }

      // Fetch questions for this document
      const { data: questionsData, error: questionsError } = await supabase
        .from('questions')
        .select('*')
        .eq('document_id', parseInt(documentId));

      if (questionsError) throw questionsError;

      // Fetch answers for this document
      const { data: answersData, error: answersError } = await supabase
        .from('answers')
        .select('*')
        .eq('document_id', parseInt(documentId));

      if (answersError) throw answersError;

      setQuestions(questionsData || []);
      setAnswers(answersData || []);

      // Initialize edited answers with current answers
      const initialEdits: Record<number, string> = {};
      answersData?.forEach(answer => {
        initialEdits[answer.question_id] = answer.answer;
      });
      setEditedAnswers(initialEdits);

    } catch (error) {
      console.error('Error loading questions and answers:', error);
      toast({
        title: "Error",
        description: "Failed to load questions and answers",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getAnswerForQuestion = (questionId: number): string => {
    if (editedAnswers[questionId]) {
      return editedAnswers[questionId];
    }
    const answer = answers.find(a => a.question_id === questionId);
    return answer?.answer || '';
  };

  const handleAnswerEdit = (questionId: number, newAnswer: string) => {
    setEditedAnswers(prev => ({
      ...prev,
      [questionId]: newAnswer
    }));
  };

  const saveEditedAnswers = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('User not authenticated');

      // Prepare batch updates for edited answers
      const updates = [];
      for (const [questionId, editedAnswer] of Object.entries(editedAnswers)) {
        const existingAnswer = answers.find(a => a.question_id === parseInt(questionId));
        
        if (existingAnswer) {
          // Update existing answer
          updates.push(
            supabase
              .from('answers')
              .update({ answer: editedAnswer })
              .eq('id', existingAnswer.id)
              .eq('user_id', session.user.id)
          );
        } else {
          // Insert new answer
          updates.push(
            supabase
              .from('answers')
              .insert({
                question_id: parseInt(questionId),
                answer: editedAnswer,
                user_id: session.user.id,
                document_id: parseInt(documentId)
              })
          );
        }
      }

      // Execute all updates
      const results = await Promise.all(updates);
      
      // Check for errors
      results.forEach((result, index) => {
        if (result.error) {
          console.error(`Error updating answer ${index}:`, result.error);
          throw result.error;
        }
      });

      console.log('✅ All edited answers saved successfully');
      
    } catch (error) {
      console.error('Error saving edited answers:', error);
      throw new Error('Failed to save edited answers');
    }
  };

  const getDocumentType = (): string => {
    // Extract file extension from original PDF URL or assume PDF
    if (originalPdfUrl.toLowerCase().includes('.docx')) {
      return 'docx';
    }
    return 'pdf';
  };

  const handleSaveRfp = async () => {
    try {
      setSaving(true);
      
      // First, save all edited answers to the database
      await saveEditedAnswers();
      
      // Get current user session and access token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('User not authenticated');
      
      // Convert editedAnswers keys to strings for API
      const stringKeyAnswers: Record<string, string> = {};
      Object.entries(editedAnswers).forEach(([questionId, answer]) => {
        stringKeyAnswers[questionId.toString()] = answer;
      });
      
      // Prepare finalize payload with customization options
      const finalizePayload: FinalizePayload = {
        document_id: parseInt(documentId),
        document_type: getDocumentType() as "pdf" | "docx",
        edited_answers: stringKeyAnswers,
        brand_hex: brandHex,
        add_cover: addCover,
        title_text: titleText,
        subtitle_text: subtitleText,
        ...(logoBase64 && { client_logo_base64: logoBase64 })
      };

      // Send request to backend finalize endpoint
      const response = await apiClient.finalizeUpload(finalizePayload);
      
      if (!response.success) {
        throw new Error(response.error || 'Backend processing failed');
      }
      
      const result = response.data;
      
      // Clean up intermediate data after successful finalization
      try {
        const { data: cleanupResult, error: cleanupError } = await supabase
          .rpc('cleanup_intermediate_data', { document_id_param: parseInt(documentId) });
        
        if (cleanupError) {
          console.error('Failed to cleanup intermediate data:', cleanupError);
          // Don't throw here, just log the error since the RFP was saved successfully
        } else if (cleanupResult) {
          console.log('✅ Intermediate data cleaned up successfully');
        }
      } catch (error) {
        console.error('Error cleaning up intermediate data:', error);
        // Don't fail the entire operation if cleanup fails
      }
      
      // Increment RFP usage counter after successful finalization
      try {
        const { data: incrementResult, error: incrementError } = await supabase
          .rpc('increment_rfp_usage', { user_id_param: session.user.id });
        
        if (incrementError) {
          console.error('Failed to increment RFP usage:', incrementError);
          // Don't throw here, just log the error since the RFP was saved successfully
        } else if (!incrementResult) {
          console.warn('RFP usage not incremented - may have reached limit or no active subscription');
        }
      } catch (error) {
        console.error('Error incrementing RFP usage:', error);
        // Don't fail the entire operation if usage increment fails
      }
      
      toast({
        title: "Final RFP saved",
        description: result.final_document_url ? (
          <a href={result.final_document_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            Download/View Generated File
          </a>
        ) : "RFP finalized successfully!",
      });
      
      onComplete();
      
    } catch (error) {
      console.error('Error saving RFP:', error);
      toast({
        title: "Error",
        description: "Failed to save RFP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Logo handling functions
  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.match(/^image\/(png|jpeg|jpg)$/)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PNG or JPG image.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (1MB = 1024 * 1024 bytes)
    if (file.size > 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 1MB.",
        variant: "destructive",
      });
      return;
    }

    setLogoFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setLogoPreview(result);
      setLogoBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview('');
    setLogoBase64('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading questions and answers...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Review & Finalize RFP</h2>
        <p className="text-muted-foreground">
          Review and edit the generated answers, then finalize your RFP
        </p>
      </div>

      {/* PDF Preview Info */}
      {originalPdfSignedUrl ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Original Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <a 
              href={originalPdfSignedUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              View Original PDF
            </a>
          </CardContent>
        </Card>
      ) : originalPdfUrl ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-amber-500" />
              Original Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">
              Generating secure link for original document...
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              Original Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">
              Original document is no longer available for viewing
            </p>
          </CardContent>
        </Card>
      )}

      {/* Customization Options */}
      <Collapsible open={showCustomization} onOpenChange={setShowCustomization}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Customization Options
                </span>
                <span className="text-sm font-normal text-muted-foreground">
                  {showCustomization ? 'Hide' : 'Show'}
                </span>
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-6">
              {/* Brand Color */}
              <div className="space-y-2">
                <Label htmlFor="brand-color">Brand Color</Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="brand-color"
                    type="color"
                    value={brandHex}
                    onChange={(e) => setBrandHex(e.target.value)}
                    className="w-16 h-10 p-1 border rounded"
                  />
                  <Input
                    type="text"
                    value={brandHex}
                    onChange={(e) => setBrandHex(e.target.value)}
                    placeholder="#0A66C2"
                    className="font-mono text-sm"
                  />
                </div>
              </div>

              {/* Cover Page Toggle */}
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="add-cover">Add Cover Page</Label>
                  <p className="text-sm text-muted-foreground">Include a professional cover page</p>
                </div>
                <Switch
                  id="add-cover"
                  checked={addCover}
                  onCheckedChange={setAddCover}
                />
              </div>

              {/* Title and Subtitle */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title-text">Title</Label>
                  <Input
                    id="title-text"
                    value={titleText}
                    onChange={(e) => setTitleText(e.target.value)}
                    placeholder="Project Proposal"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subtitle-text">Subtitle</Label>
                  <Input
                    id="subtitle-text"
                    value={subtitleText}
                    onChange={(e) => setSubtitleText(e.target.value)}
                    placeholder="Generated responses for your RFP"
                  />
                </div>
              </div>

              {/* Logo Upload */}
              <div className="space-y-3">
                <Label>Company Logo (Optional)</Label>
                <div className="flex items-center gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Logo
                  </Button>
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <span className="text-sm text-muted-foreground">
                    PNG/JPG, max 1MB, 70-200px tall recommended
                  </span>
                </div>

                {/* Logo Preview */}
                {logoPreview && (
                  <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30">
                    <div className="relative">
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="h-16 w-auto max-w-32 object-contain border rounded"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{logoFile?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {logoFile && `${(logoFile.size / 1024).toFixed(1)} KB`}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeLogo}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Questions and Answers */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Questions and Answers ({questions.length})</h3>
        
        {questions.map((question) => {
          const currentAnswer = getAnswerForQuestion(question.id);
          const isEditing = editingQuestionId === question.id;
          
          return (
            <Card key={question.id} className="border-l-4 border-l-primary">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Question */}
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-1">
                      {question.section && `[${question.section}] `}Question:
                    </h4>
                    <p className="text-sm">{question.question}</p>
                  </div>
                  
                  {/* Answer */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-sm text-muted-foreground">Answer:</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingQuestionId(isEditing ? null : question.id)}
                      >
                        <Edit3 className="h-4 w-4" />
                        {isEditing ? 'Cancel' : 'Edit'}
                      </Button>
                    </div>
                    
                    {isEditing ? (
                      <Textarea
                        value={currentAnswer}
                        onChange={(e) => handleAnswerEdit(question.id, e.target.value)}
                        placeholder="Enter your answer..."
                        className="min-h-[100px]"
                      />
                    ) : (
                      <div className="bg-muted p-3 rounded-md">
                        <p className="text-sm whitespace-pre-wrap">
                          {currentAnswer || 'No answer provided'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Save Button */}
      <div className="flex justify-center pt-6">
        <Button 
          onClick={handleSaveRfp}
          disabled={saving}
          size="lg"
          className="min-w-[200px]"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Generating PDF...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Finalize and Save RFP
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
