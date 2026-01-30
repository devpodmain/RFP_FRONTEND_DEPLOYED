
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Upload, 
  User, 
  BarChart3, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Brain,
  Zap,
  Target,
  TrendingUp,
  Search,
  Lock
} from 'lucide-react';
import Layout from '@/components/Layout';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import SendRfpEmail from '@/components/SendRfpEmail';
import { getFinalDocumentSignedUrl } from '@/utils/supabase';

interface UserProfile {
  company_name?: string;
  contact_name?: string;
  email?: string;
  total_employees?: number;
  years_experience?: number;
}

interface FinalDocument {
  id: string;
  document_id: number;
  created_at: string;
  final_pdf_url: string;
}

interface DashboardStats {
  totalFinalDocuments: number;
  totalUploadedDocuments: number;
  successRate: number;
  recentFinalDocuments: FinalDocument[];
  userProfile: UserProfile | null;
  currentSubscription: {
    plan_name: string;
    rfp_limit: number;
    rfp_used_today: number;
    status: string;
    end_date?: string;
    is_expired?: boolean;
  } | null;
}

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalFinalDocuments: 0,
    totalUploadedDocuments: 0,
    successRate: 0,
    recentFinalDocuments: [],
    userProfile: null,
    currentSubscription: null,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('access_token');
      if (!token) {
        navigate('/login');
        return;
      }
      loadDashboardData();
    };

    checkAuth();
  }, [navigate]);

  // Smart refresh logic for tab switching
  useEffect(() => {
    let lastVisibilityChange = Date.now();
    
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const now = Date.now();
        // Only refresh if tab was hidden for more than 30 seconds
        if (now - lastVisibilityChange > 30000) {
          loadDashboardData();
        }
      } else {
        lastVisibilityChange = Date.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const userId = localStorage.getItem('user_id');
      if (!userId) return;

      // Load user profile
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      // Load final documents (completed RFPs)
      const { data: documents, error: docsError } = await supabase
        .from('final_documents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (docsError) throw docsError;

      // Load total uploaded documents count
      const { count: totalUploaded } = await supabase
        .from('documents')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      const totalFinalDocuments = documents?.length || 0;
      const totalUploadedDocuments = totalUploaded || 0;
      
      // Calculate success rate
      const successRate = totalUploadedDocuments > 0 
        ? Math.round((totalFinalDocuments / totalUploadedDocuments) * 100)
        : 0;

      // Load current subscription using the new function with expiry check
      const { data: subscriptionData } = await supabase
        .rpc('get_user_active_subscription', { user_id: userId });

      const subscription = subscriptionData && subscriptionData.length > 0 ? subscriptionData[0] : null;

      setStats({
        totalFinalDocuments,
        totalUploadedDocuments,
        successRate,
        recentFinalDocuments: documents?.slice(0, 5) || [],
        userProfile: profile,
        currentSubscription: subscription
      });

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data. Please refresh the page.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Sign out from Supabase
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    // Clear all auth tokens
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_id');
    localStorage.removeItem('authToken'); // Legacy cleanup
    localStorage.removeItem('userId'); // Legacy cleanup
    
    // Redirect to login
    window.location.href = '/login';
  };

  const handleDownloadDocument = async (documentId: string) => {
    try {
      const signedUrl = await getFinalDocumentSignedUrl(documentId);
      window.open(signedUrl, '_blank');
    } catch (error) {
      console.error('Error generating download link:', error);
      toast({
        title: "Error",
        description: "Failed to generate download link. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 min-h-screen">
        {/* Header */}
        <div className="mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
              Welcome back, {stats.userProfile?.contact_name || 'User'}!
            </h1>
            <p className="text-gray-600 text-lg">
              {stats.userProfile?.company_name ? 
                `Managing RFP automation for ${stats.userProfile.company_name}` :
                'Manage your RFP documents and automate responses with AI'
              }
            </p>
          </div>
        </div>

        {/* Current Subscription Status */}
        {stats.currentSubscription && (
          <Card className={`mb-8 border-0 shadow-xl backdrop-blur-sm ${
            stats.currentSubscription.status === 'expired' 
              ? 'bg-red-50/80 border-red-200' 
              : 'bg-white/80'
          }`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Badge 
                  variant={stats.currentSubscription.status === 'expired' ? "destructive" : "secondary"} 
                  className="text-sm"
                >
                  {stats.currentSubscription.plan_name} Plan
                </Badge>
                {stats.currentSubscription.status === 'expired' && (
                  <Badge variant="destructive" className="text-xs">
                    EXPIRED
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats.currentSubscription.status === 'expired' ? (
                <div className="text-center p-6">
                  <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-red-700 mb-2">
                    Your subscription has expired
                  </h3>
                  <p className="text-red-600 mb-4">
                    You don't have any credits remaining. Please upgrade to continue using our services.
                  </p>
                  <Button 
                    onClick={() => navigate('/subscription')}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Upgrade Now
                  </Button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <p className="text-2xl font-bold text-blue-600">{stats.currentSubscription.rfp_limit}</p>
                      <p className="text-sm text-blue-600">
                        {stats.currentSubscription.plan_name === 'Trial' ? 'Total Limit' : 'Daily Limit'}
                      </p>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">{stats.currentSubscription.rfp_used_today}</p>
                      <p className="text-sm text-green-600">Used</p>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <p className="text-2xl font-bold text-purple-600">
                        {stats.currentSubscription.rfp_limit - stats.currentSubscription.rfp_used_today}
                      </p>
                      <p className="text-sm text-purple-600">Remaining</p>
                    </div>
                  </div>
                  {stats.currentSubscription.end_date && (
                    <div className="mt-4 p-3 bg-amber-50 rounded-lg text-center">
                      <p className="text-sm text-amber-700">
                        Expires on: {new Date(stats.currentSubscription.end_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                  <div className="mt-4 flex justify-center">
                    <Button 
                      onClick={() => navigate('/subscription')}
                      variant="outline"
                    >
                      Manage Subscription
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {!stats.currentSubscription && (
          <Card className="mb-8 border-0 shadow-xl backdrop-blur-sm bg-gradient-to-r from-blue-50 to-purple-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <AlertCircle className="h-6 w-6 text-blue-500" />
                No Active Subscription
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                Get started with a subscription plan to access RFP automation features.
              </p>
              <Button 
                onClick={() => navigate('/subscription')}
                className="bg-gradient-to-r from-primary to-accent"
              >
                View Subscription Plans
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Admin Panel Access for devpodmain@gmail.com */}
        {stats.userProfile?.email === 'devpodmain@gmail.com' && (
          <Card className="mb-8 border-0 shadow-xl backdrop-blur-sm bg-gradient-to-r from-amber-50 to-orange-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <AlertCircle className="h-6 w-6 text-amber-500" />
                Admin Panel
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                Access admin features to manage subscription plans and system settings.
              </p>
              <Button 
                onClick={() => navigate('/admin/plans')}
                className="bg-gradient-to-r from-amber-500 to-orange-500"
              >
                Manage Plans
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Backend Integration Status - Admin Only */}
        {stats.userProfile?.email === 'devpodmain@gmail.com' && (
          <Card className="mb-8 border-0 shadow-xl backdrop-blur-sm bg-white/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Zap className="h-6 w-6 text-green-500" />
                Backend Integration Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium text-green-900">API Connection</p>
                    <p className="text-sm text-green-600">Active</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium text-green-900">Authentication</p>
                    <p className="text-sm text-green-600">Working</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium text-green-900">File Upload</p>
                    <p className="text-sm text-green-600">Ready</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium text-green-900">AI Extraction</p>
                    <p className="text-sm text-green-600">Available</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80 hover:shadow-2xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed RFPs</p>
                  <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {stats.totalFinalDocuments}
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-r from-blue-100 to-purple-100 rounded-xl">
                  <FileText className="h-8 w-8 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80 hover:shadow-2xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Success Rate</p>
                  <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">
                    {stats.totalUploadedDocuments > 0 ? `${stats.successRate}%` : 'N/A'}
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-r from-green-100 to-teal-100 rounded-xl">
                  <TrendingUp className="h-8 w-8 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80 hover:shadow-2xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Company Experience</p>
                  <p className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                    {stats.userProfile?.years_experience || 0}y
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-r from-orange-100 to-red-100 rounded-xl">
                  <Target className="h-8 w-8 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80 hover:shadow-2xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Team Size</p>
                  <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    {stats.userProfile?.total_employees || 0}
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl">
                  <TrendingUp className="h-8 w-8 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions / Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Upload RFP Card */}
          <Card className="border-0 shadow-xl backdrop-blur-sm bg-gradient-to-r from-blue-50 to-purple-50 hover:shadow-2xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-blue-100 to-purple-100 rounded-xl">
                  <Upload className="h-8 w-8 text-blue-600" />
                </div>
                <Badge variant="secondary">Core Feature</Badge>
              </div>
              <h3 className="text-xl font-semibold mb-2">Create RFP Response</h3>
              <p className="text-gray-600 mb-4">Upload RFP documents and generate automated responses using AI</p>
              <Button 
                onClick={() => navigate('/upload')} 
                className="w-full bg-gradient-to-r from-primary to-accent"
              >
                Start Creating
              </Button>
            </CardContent>
          </Card>


          {/* Profile Management Card */}
          <Card className="border-0 shadow-xl backdrop-blur-sm bg-gradient-to-r from-orange-50 to-red-50 hover:shadow-2xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-r from-orange-100 to-red-100 rounded-xl">
                  <User className="h-8 w-8 text-orange-600" />
                </div>
                <Badge variant="secondary">Setup</Badge>
              </div>
              <h3 className="text-xl font-semibold mb-2">Company Profile</h3>
              <p className="text-gray-600 mb-4">Manage your company information and RFP response templates</p>
              <Button 
                onClick={() => navigate('/profile')} 
                className="w-full bg-gradient-to-r from-orange-500 to-red-500"
              >
                Manage Profile
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Documents */}
          <Card className="lg:col-span-2 border-0 shadow-xl backdrop-blur-sm bg-white/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-primary" />
                Completed RFPs
              </CardTitle>
              <CardDescription>
                Your finalized RFP documents ready for download
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats.recentFinalDocuments.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No completed RFPs yet</p>
                  <Button onClick={() => navigate('/upload')} className="bg-gradient-to-r from-primary to-accent">
                    <Upload className="mr-2 h-4 w-4" />
                    Create Your First RFP
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {stats.recentFinalDocuments.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">RFP Document #{doc.document_id}</p>
                          <p className="text-sm text-gray-600">
                            {new Date(doc.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <SendRfpEmail 
                          documentId={doc.id}
                          documentName={`RFP-${doc.document_id}`}
                        />
                        <Button
                          onClick={() => handleDownloadDocument(doc.id)}
                          size="sm"
                          className="bg-primary text-white hover:bg-primary/90"
                        >
                          Download PDF
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button 
                    onClick={() => navigate('/upload')} 
                    variant="outline" 
                    className="w-full mt-4"
                  >
                    Create New RFP
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Company Profile Summary */}
          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <User className="h-6 w-6 text-primary" />
                Company Profile
              </CardTitle>
              <CardDescription>
                Your company information
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats.userProfile ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Company</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {stats.userProfile.company_name || 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Contact</p>
                    <p className="text-gray-900">
                      {stats.userProfile.contact_name || 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Email</p>
                    <p className="text-gray-900">
                      {stats.userProfile.email || 'Not specified'}
                    </p>
                  </div>
                  <Button 
                    onClick={() => navigate('/profile')} 
                    variant="outline" 
                    className="w-full"
                  >
                    Edit Profile
                  </Button>
                </div>
              ) : (
                <div className="text-center py-6">
                  <AlertCircle className="h-8 w-8 text-amber-500 mx-auto mb-3" />
                  <p className="text-gray-600 mb-4">Complete your profile</p>
                  <Button 
                    onClick={() => navigate('/profile')} 
                    className="bg-gradient-to-r from-primary to-accent"
                  >
                    Setup Profile
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
