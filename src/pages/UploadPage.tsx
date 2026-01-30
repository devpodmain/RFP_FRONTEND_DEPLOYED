
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Loader2, Eye, Trash2, Plus, ArrowLeft } from 'lucide-react';
import Layout from '@/components/Layout';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import RfpWizard from '@/components/RfpWizard';
import { getFinalDocumentSignedUrl, createSignedUrlFromPath, getDocumentSignedUrl } from '@/utils/supabase';
import { useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Document {
  id: number;
  filename: string;
  uploaded_at: string;
  file_url: string;
}

interface FinalDocument {
  id: string;
  document_id: number;
  final_pdf_url: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  document_name?: string; // We'll get this from a join
}

const UploadPage = () => {
  const [showWizard, setShowWizard] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [finalDocuments, setFinalDocuments] = useState<FinalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { subscription, loading: subscriptionLoading, refreshSubscription } = useSubscriptionStatus();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('access_token');
      if (!token) {
        navigate('/login');
        return;
      }
      loadDocuments();
    };

    checkAuth();
  }, [navigate]);

  // Check RFP limits before allowing new generation
  const canGenerateRFP = () => {
    if (!subscription) return false;
    
    // Block expired subscriptions completely
    if (subscription.is_expired || subscription.status === 'expired') {
      return false;
    }
    
    // For Trial plan, check total usage (not daily)
    if (subscription.plan_name === 'Trial') {
      return subscription.rfp_used_today === 0; // Trial gets 1 RFP total
    }
    
    // For paid plans, check daily limit (only if not expired)
    return subscription.rfp_used_today < (subscription.rfp_limit || 1);
  };

  const handleStartWizard = () => {
    if (!canGenerateRFP()) {
      if (subscription?.is_expired || subscription?.status === 'expired') {
        toast({
          title: "Subscription Expired",
          description: "Your subscription has expired. Please upgrade to continue generating RFPs.",
          variant: "destructive",
        });
      } else if (subscription?.plan_name === 'Trial') {
        toast({
          title: "Trial Limit Reached",
          description: "You've used your free RFP. Upgrade to Pro to generate unlimited RFPs.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Daily Limit Reached", 
          description: `You've reached your daily limit of ${subscription?.rfp_limit || 1} RFPs. Upgrade for higher limits.`,
          variant: "destructive",
        });
      }
      navigate('/subscription');
      return;
    }
    setShowWizard(true);
  };

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const userId = localStorage.getItem('userId');
      if (!userId) return;

      // Load regular documents
      const { data: docs, error: docsError } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', userId)
        .order('uploaded_at', { ascending: false });

      if (docsError) throw docsError;
      setDocuments(docs || []);

      // Load final documents
      const { data: finalDocs, error: finalDocsError } = await supabase
        .from('final_documents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (finalDocsError) throw finalDocsError;
      
      // Get document names for final documents with error handling
      const finalDocsWithNames = [];
      if (finalDocs && finalDocs.length > 0) {
        for (const finalDoc of finalDocs) {
          try {
            const { data: docData, error: docError } = await supabase
              .from('documents')
              .select('filename')
              .eq('id', finalDoc.document_id)
              .maybeSingle(); // Use maybeSingle to handle missing documents
            
            // Use consistent naming format like Dashboard
            const documentName = `RFP-${finalDoc.document_id}`;
            
            finalDocsWithNames.push({
              ...finalDoc,
              document_name: documentName
            });
          } catch (error) {
            // Still add the final document with a consistent name format
            finalDocsWithNames.push({
              ...finalDoc,
              document_name: `RFP-${finalDoc.document_id}`
            });
          }
        }
      }
      
      setFinalDocuments(finalDocsWithNames);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load documents. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleWizardComplete = () => {
    setShowWizard(false);
    loadDocuments();
  };

  const handleDelete = async (docId: number) => {
    const userId = localStorage.getItem('userId');
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', docId)
        .eq('user_id', userId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Document deleted successfully!",
      });

      await loadDocuments();

    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "Failed to delete document. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteFinalDocument = async (docId: string) => {
    const userId = localStorage.getItem('userId');
    if (!userId) return;

    try {
      // Get the document details first to delete from storage
      const { data: doc, error: fetchError } = await supabase
        .from('final_documents')
        .select('final_pdf_url')
        .eq('id', docId)
        .eq('user_id', userId)
        .single();

      if (fetchError) throw fetchError;

      // Delete from database
      const { error: deleteError } = await supabase
        .from('final_documents')
        .delete()
        .eq('id', docId)
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      // Delete from storage if final_pdf_url exists
      if (doc?.final_pdf_url) {
        const fileName = doc.final_pdf_url.split('/').pop();
        if (fileName) {
          await supabase.storage
            .from('final-documents')
            .remove([fileName]);
        }
      }

      toast({
        title: "Success",
        description: "Final document deleted successfully!",
      });

      await loadDocuments();

    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "Failed to delete final document. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleViewDocument = async (doc: Document) => {
    try {
      if (!doc.file_url) {
        toast({
          title: "Document Not Available",
          description: "The original document file is no longer available.",
          variant: "destructive",
        });
        return;
      }

      const signedUrl = await getDocumentSignedUrl(doc.id);
      if (signedUrl) {
        window.open(signedUrl, '_blank');
      } else {
        toast({
          title: "Error",
          description: "Could not generate secure document link. The file may have been moved or deleted.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Document Access Error",
        description: "Unable to access the document. It may have been moved or deleted.",
        variant: "destructive",
      });
    }
  };

  const handleViewFinalDocument = async (doc: FinalDocument) => {
    try {
      const signedUrl = await getFinalDocumentSignedUrl(doc.id);
      if (signedUrl) {
        window.open(signedUrl, '_blank');
      } else {
        toast({
          title: "Document Not Available",
          description: "The final document could not be accessed. It may have been moved or deleted.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Document Access Error",
        description: "Unable to access the final document. Please try downloading it again or contact support.",
        variant: "destructive",
      });
    }
  };

  if (showWizard) {
    return (
      <Layout>
        <div className="py-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 min-h-screen">
          <div className="mb-6 flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => setShowWizard(false)}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Documents
            </Button>
          </div>
          <RfpWizard onComplete={handleWizardComplete} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 min-h-screen">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
            RFP Management
          </h1>
          <p className="text-gray-600 text-lg">
            Create, manage, and generate RFP responses with AI assistance.
          </p>
        </div>

        {/* Profile Completion Disclaimer */}
        <Alert className="mb-6 border-blue-200 bg-blue-50/50">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Important:</strong> Please complete your company profile information first. 
            RFP generation requires complete profile details to create accurate responses. 
            You can complete your profile in the <a href="/profile" className="underline hover:text-blue-900">Profile section</a>.
          </AlertDescription>
        </Alert>

        {/* Create New RFP */}
        <Card className="mb-8 border-0 shadow-xl backdrop-blur-sm bg-white/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Plus className="h-6 w-6 text-primary" />
              Create New RFP
            </CardTitle>
            <CardDescription>
              Start a new RFP generation process with our AI-powered wizard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="mb-6">
                <div className="w-16 h-16 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Ready to create a new RFP?
                </h3>
                <p className="text-gray-600 mb-6">
                  Our wizard will guide you through uploading, extracting questions, and generating responses.
                </p>
              </div>
              {subscriptionLoading ? (
                <Button disabled size="lg" className="px-8">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Checking Limits...
                </Button>
              ) : !subscription ? (
                <div className="space-y-4">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      No subscription found. Get a free trial to start generating RFPs.
                    </AlertDescription>
                  </Alert>
                  <Button
                    onClick={() => navigate('/subscription')}
                    size="lg"
                    className="bg-gradient-to-r from-primary to-accent hover:opacity-90 px-8"
                  >
                    Get Free Trial
                  </Button>
                </div>
              ) : !canGenerateRFP() ? (
                <div className="space-y-4">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      {subscription.is_expired || subscription.status === 'expired'
                        ? "Your subscription has expired. Please upgrade to continue generating RFPs."
                        : subscription.plan_name === 'Trial' 
                          ? "You've used your free RFP. Upgrade to Pro to generate more RFPs."
                          : `Daily limit reached (${subscription.rfp_used_today}/${subscription.rfp_limit}). Upgrade for higher limits.`
                      }
                    </AlertDescription>
                  </Alert>
                  <Button
                    onClick={() => navigate('/subscription')}
                    size="lg"
                    className="bg-gradient-to-r from-primary to-accent hover:opacity-90 px-8"
                  >
                    Upgrade Plan
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={handleStartWizard}
                  size="lg"
                  className="bg-gradient-to-r from-primary to-accent hover:opacity-90 px-8"
                >
                  <Plus className="mr-2 h-5 w-5" />
                  Start New RFP Wizard
                  <span className="ml-2 text-xs bg-white/20 px-2 py-1 rounded">
                    {subscription.plan_name === 'Trial' ? 'Free RFP' : `${subscription.rfp_limit - subscription.rfp_used_today} left today`}
                  </span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Saved RFPs / Documents */}
        <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-primary" />
              Your RFPs & Documents
            </CardTitle>
            <CardDescription>
              View and manage your saved RFPs and uploaded documents
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2 text-gray-600">Loading documents...</span>
              </div>
            ) : documents.length === 0 && finalDocuments.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-gray-900 mb-2">No RFPs created yet</h3>
                <p className="text-gray-600 mb-6">Create your first RFP using the wizard above</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Final Documents Section */}
                {finalDocuments.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-green-600" />
                      Final RFP Documents
                    </h3>
                    <div className="space-y-3">
                      {finalDocuments.map((doc) => (
                        <div
                          key={`final-${doc.id}`}
                          className="flex items-center justify-between p-6 border border-green-200 bg-green-50/50 rounded-xl hover:bg-green-50 transition-all duration-300 hover:shadow-md"
                        >
                          <div className="flex items-center space-x-4">
                            <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-green-100 to-green-200 rounded-xl">
                              <FileText className="h-6 w-6 text-green-600" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900 text-lg">{doc.document_name || 'Final RFP Document'}</h4>
                              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                                <span>Created {new Date(doc.created_at).toLocaleDateString()}</span>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  Final RFP
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2"
                              onClick={() => handleViewFinalDocument(doc)}
                            >
                              <Eye className="h-4 w-4" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => handleDeleteFinalDocument(doc.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Regular Documents Section */}
                {documents.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-blue-600" />
                      Uploaded Documents
                    </h3>
                    <div className="space-y-3">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-6 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-300 hover:shadow-md"
                        >
                          <div className="flex items-center space-x-4">
                            <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-blue-100 to-blue-200 rounded-xl">
                              <FileText className="h-6 w-6 text-blue-600" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900 text-lg">{doc.filename}</h4>
                              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                                <span>Created {new Date(doc.uploaded_at).toLocaleDateString()}</span>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  Uploaded
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2"
                              onClick={() => handleViewDocument(doc)}
                            >
                              <Eye className="h-4 w-4" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => handleDelete(doc.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default UploadPage;
