import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { 
  Upload, 
  FileText, 
  Loader2, 
  CheckCircle, 
  Brain, 
  Edit, 
  Save,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  FileCheck
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { apiClient } from '@/utils/api';
import { PdfEditor } from './PdfEditor';
import InfoCheckpoint from './InfoCheckpoint';
import { useFlowGuard } from '@/contexts/FlowGuardContext';
import { useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface Question {
  id: number;
  question: string;
  section: string;
  context?: string;
  hash?: string;
  answer?: string;
}

interface RfpWizardProps {
  onComplete: () => void;
}

const RfpWizard = ({ onComplete }: RfpWizardProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [documentId, setDocumentId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [rfpTitle, setRfpTitle] = useState('');
  const { toast } = useToast();
  const flowGuard = useFlowGuard();
  const { subscription, refreshSubscription } = useSubscriptionStatus();

  // Block expired users from accessing the wizard
  useEffect(() => {
    if (subscription && (subscription.is_expired || subscription.status === 'expired')) {
      toast({
        title: "Subscription Expired",
        description: "Your subscription has expired. Redirecting to upgrade page.",
        variant: "destructive",
      });
      onComplete(); // Return to previous page
    }
  }, [subscription, toast, onComplete]);

  // Enter RFP flow on mount, exit on unmount
  useEffect(() => {
    flowGuard.enterFlow('rfp');
    
    return () => {
      flowGuard.exitFlow();
    };
  }, []);

  // Proactively refresh auth tokens during long RFP sessions
  useEffect(() => {
    let interval: number | undefined;
    (async () => {
      try {
        await supabase.auth.refreshSession();
      } catch (e) {
        // Session refresh failed
      }
      interval = window.setInterval(() => {
        supabase.auth.refreshSession().catch(() => {
          // Periodic refresh failed
        });
      }, 45 * 60 * 1000); // 45 minutes
    })();

    return () => {
      if (interval) window.clearInterval(interval);
    };
  }, []);

  const steps = [
    { id: 1, title: 'Upload Document', icon: Upload },
    { id: 2, title: 'Extract Questions', icon: FileText },
    { id: 3, title: 'Info Checkpoint', icon: CheckCircle },
    { id: 4, title: 'Generate Answers', icon: Brain },
    { id: 5, title: 'Review & Finalize', icon: Edit },
    { id: 6, title: 'Save RFP', icon: Save }
  ];

  const getStepProgress = () => (currentStep / steps.length) * 100;

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === 'application/pdf') {
        setFile(selectedFile);
        setRfpTitle(selectedFile.name.replace('.pdf', ''));
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please select a PDF file.",
          variant: "destructive",
        });
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    // Check for Supabase session before upload
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast({
        title: "Authentication Required",
        description: "Please log in to upload documents.",
        variant: "destructive",
      });
      return;
    }

    try {
      setUploading(true);
      
      // Clear previous state to prevent stale data
      setDocumentId(null);
      setQuestions([]);
      
      // Upload to backend API - this handles everything
      const backendResponse = await apiClient.uploadDocument(file);
      
      if (!backendResponse.success || !backendResponse.data) {
        throw new Error(backendResponse.error || 'Upload failed');
      }

      const { document_id } = backendResponse.data;
      const parsedDocId = parseInt(document_id);
      setDocumentId(parsedDocId);
      
      setCurrentStep(2);
      
      toast({
        title: "Upload Successful",
        description: "Document uploaded successfully!",
      });
      
      // Auto-start extraction using the parsed document ID
      await handleExtraction(parsedDocId.toString());

    } catch (error) {
      console.error('Upload failed:', error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload document.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleExtraction = async (backendDocId: string) => {
    try {
      setExtracting(true);
      
      // Validate document ID
      if (!backendDocId) {
        throw new Error('No document ID provided for extraction');
      }
      
      // Check auth session before making requests
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Please log in to continue');
      }
      
      const extractResponse = await apiClient.extractQuestions(backendDocId);
      
      console.log('🔍 Full extract response:', extractResponse);
      console.log('🔍 Extract response data:', extractResponse.data);
      
      if (extractResponse.success && extractResponse.data) {
        console.log('🔍 Extract data status:', extractResponse.data.status);
        
        // Check if extraction was successful
        if (extractResponse.data.status === "success") {
          const extractedQuestions = extractResponse.data.questions || [];
          
          if (extractedQuestions && extractedQuestions.length > 0) {
            // Convert backend questions to frontend format
            const formattedQuestions = extractedQuestions.map(q => ({
              id: parseInt(q.id),
              question: q.question,
              section: q.section || '',
              context: q.context,
              hash: q.hash,
              answer: ''
            }));
            
            setQuestions(formattedQuestions);
          }
          
          setCurrentStep(3);
          
        toast({
          title: "Success",
          description: `${extractResponse.data.inserted_count || extractedQuestions.length} questions extracted successfully!`,
        });
        } else {
          throw new Error(extractResponse.data.message || 'Question extraction failed');
        }
      } else {
        throw new Error(extractResponse.error || 'Question extraction failed');
      }
    } catch (error) {
      console.error('Extraction failed:', error);
      toast({
        title: "Extraction Failed",
        description: "Failed to extract questions. Please try again.",
        variant: "destructive",
      });
    } finally {
      setExtracting(false);
    }
  };

  const handleGenerateAnswers = async () => {
    if (!documentId) {
      console.error('❌ No document ID available for answer generation');
      return;
    }
    
    try {
      setGenerating(true);
      
      console.log('🧠 Starting answer generation with document ID:', {
        state_documentId: documentId,
        string_version: documentId.toString(),
        questions_count: questions.length
      });
      
      // Check auth session before making requests
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Please log in to continue');
      }

      // Check subscription limits before generation
      if (!subscription) {
        toast({
          title: "No Subscription",
          description: "Please get a subscription to generate RFP responses.",
          variant: "destructive",
        });
        return;
      }

      // Block expired subscriptions
      if (subscription.is_expired || subscription.status === 'expired') {
        toast({
          title: "Subscription Expired",
          description: "Your subscription has expired. Please upgrade to continue generating RFPs.",
          variant: "destructive",
        });
        return;
      }

      // Check if user has exceeded limits
      if (subscription.plan_name === 'Trial' && subscription.rfp_used_today > 0) {
        toast({
          title: "Trial Limit Reached", 
          description: "You've used your free RFP. Upgrade to Pro to generate more RFPs.",
          variant: "destructive",
        });
        return;
      }

      if (subscription.plan_name !== 'Trial' && subscription.rfp_used_today >= (subscription.rfp_limit || 1)) {
        toast({
          title: "Daily Limit Reached",
          description: `You've reached your daily limit of ${subscription.rfp_limit} RFPs. Upgrade for higher limits.`,
          variant: "destructive", 
        });
        return;
      }
      
      const generateResponse = await apiClient.generateAnswers(documentId.toString());
      
      if (generateResponse.success && generateResponse.data) {
        const { answers } = generateResponse.data;
        
        // Update questions with AI-generated answers
        const updatedQuestions = questions.map(q => {
          const matchingAnswer = answers.find(a => a.question_id === q.id.toString());
          return {
            ...q,
            answer: matchingAnswer ? matchingAnswer.answer : q.answer
          };
        });
        
        setQuestions(updatedQuestions);
        
        // Also fetch questions from Supabase to ensure we have the latest data
        const { data: supabaseQuestions } = await supabase
          .from('questions')
          .select('*')
          .eq('document_id', documentId);
          
        const { data: supabaseAnswers } = await supabase
          .from('answers')
          .select('*')
          .eq('document_id', documentId);
          
        if (supabaseQuestions) {
          const questionsWithAnswers = supabaseQuestions.map(q => {
            const answer = supabaseAnswers?.find(a => a.question_id === q.id);
            return {
              id: q.id,
              question: q.question || '',
              section: q.section || '',
              context: q.context,
              hash: q.hash,
              answer: answer?.answer || ''
            };
          });
          setQuestions(questionsWithAnswers);
        }
        
        setCurrentStep(5);
        
        toast({
          title: "Answers Generated",
          description: `AI has generated answers successfully!`,
        });
      } else {
        console.error('❌ Answer generation failed:', generateResponse);
        throw new Error(generateResponse.error || 'Answer generation failed');
      }
    } catch (error) {
      console.error('Generation failed:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate answers. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleAnswerChange = (questionId: number, answer: string) => {
    setQuestions(prev => prev.map(q => 
      q.id === questionId ? { ...q, answer } : q
    ));
  };

  const handleSaveRfp = async () => {
    try {
      setSaving(true);
      
      // Simulate saving RFP
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: "RFP Saved",
        description: "Your RFP has been saved successfully!",
      });
      
      setCurrentStep(6);
      setTimeout(() => {
        onComplete();
      }, 2000);
      
    } catch (error) {
      console.error('Save failed:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save RFP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return file !== null;
      case 2: return questions.length > 0;
      case 3: return true; // Info checkpoint is always optional
      case 4: return questions.every(q => q.answer);
      case 5: return rfpTitle.trim() !== '';
      default: return true;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <Card className="border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <Upload className="h-8 w-8 text-primary" />
                Upload Your RFP Document
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-center w-full">
                <label
                  htmlFor="wizard-file-input"
                  className="flex flex-col items-center justify-center w-full h-64 border-2 border-gray-300 border-dashed rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    {file ? (
                      <>
                        <CheckCircle className="w-12 h-12 mb-4 text-green-500" />
                        <p className="mb-2 text-lg text-gray-700 font-medium">
                          {file.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          Ready to upload and process
                        </p>
                      </>
                    ) : (
                      <>
                        <Upload className="w-12 h-12 mb-4 text-gray-400" />
                        <p className="mb-2 text-lg text-gray-500">
                          <span className="font-semibold">Click to upload</span> or drag and drop
                        </p>
                        <p className="text-sm text-gray-500">PDF files only</p>
                      </>
                    )}
                  </div>
                  <Input
                    id="wizard-file-input"
                    type="file"
                    accept=".pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>
              </div>
              
              {file && (
                <div className="flex justify-center">
                  <Button
                    onClick={handleUpload}
                    disabled={uploading}
                    size="lg"
                    className="bg-gradient-to-r from-primary to-accent hover:opacity-90 px-8"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-5 w-5" />
                        Upload & Start Processing
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 2:
        return (
          <Card className="border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <FileText className="h-8 w-8 text-primary animate-pulse" />
                Extracting Questions
              </CardTitle>
            </CardHeader>
            <CardContent className="py-12">
              <div className="flex flex-col items-center space-y-6">
                <div className="relative">
                  <div className="w-24 h-24 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center">
                    <Brain className="h-12 w-12 text-white animate-pulse" />
                  </div>
                  <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping"></div>
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-semibold mb-2">Processing your document...</h3>
                  <p className="text-gray-600">AI is analyzing and extracting questions from your RFP</p>
                  <p className="text-sm text-gray-500 mt-2">This may take several minutes - please be patient</p>
                </div>
                {extracting && (
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <span className="text-primary">Extracting questions - AI processing in progress...</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );

      case 3:
        return documentId ? (
          <InfoCheckpoint 
            documentId={documentId}
            onContinue={() => setCurrentStep(4)}
          />
        ) : (
          <div className="text-center p-8">
            <p className="text-red-500">Error: No document ID available</p>
          </div>
        );


      case 4:
        return (
          <Card className="border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <Brain className="h-8 w-8 text-primary" />
                Generate AI Answers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center">
                <p className="text-lg text-gray-600 mb-6">
                  Ready to generate AI-powered answers using your RFP questions and provided context.
                </p>
                <Button
                  onClick={handleGenerateAnswers}
                  disabled={generating}
                  size="lg"
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 px-8"
                >
                  {generating ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Generating Answers - This may take several minutes...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-5 w-5" />
                      Generate Answers with AI
                    </>
                  )}
                </Button>
              </div>
              
              {generating && (
                <div className="flex flex-col items-center space-y-4 py-8">
                  <div className="relative">
                    <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                      <Brain className="h-8 w-8 text-white animate-bounce" />
                    </div>
                  </div>
                  <p className="text-purple-600 font-medium">AI is crafting intelligent responses - this may take several minutes, please wait...</p>
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 5:
        return documentId ? (
          <PdfEditor 
            documentId={documentId.toString()} 
            onComplete={onComplete}
          />
        ) : (
          <div className="text-center p-8">
            <p className="text-red-500">Error: No document ID available</p>
          </div>
        );

      case 6:
        return (
          <Card className="border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <FileCheck className="h-8 w-8 text-green-500" />
                RFP Complete!
              </CardTitle>
            </CardHeader>
            <CardContent className="py-12">
              <div className="flex flex-col items-center space-y-6">
                <div className="w-24 h-24 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-12 w-12 text-white" />
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-semibold mb-2">Your RFP has been saved successfully!</h3>
                  <p className="text-gray-600">You can now view and manage it in your dashboard.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Progress Header */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">RFP Generation Wizard</h2>
          <span className="text-sm text-gray-500">
            Step {currentStep} of {steps.length}
          </span>
        </div>
        
        <Progress value={getStepProgress()} className="mb-4" />
        
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            
            return (
              <div key={step.id} className="flex flex-col items-center space-y-2">
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center transition-all
                  ${isActive ? 'bg-primary text-white' : 
                    isCompleted ? 'bg-green-500 text-white' : 
                    'bg-gray-200 text-gray-400'}
                `}>
                  {isCompleted ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                <span className={`text-xs font-medium ${
                  isActive ? 'text-primary' : 
                  isCompleted ? 'text-green-600' : 
                  'text-gray-400'
                }`}>
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      {renderStepContent()}

      {/* Navigation */}
      {currentStep > 1 && currentStep < 6 && currentStep !== 3 && currentStep !== 5 && (
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentStep(prev => prev - 1)}
            disabled={uploading || extracting || generating || saving}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>
        </div>
      )}
    </div>
  );
};

export default RfpWizard;