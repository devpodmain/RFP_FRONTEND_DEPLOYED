import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Save, ArrowLeft } from 'lucide-react';
import Layout from '@/components/Layout';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ProfileData {
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  website: string;
  industry: string;
  head_office_address: string;
  total_employees: number;
  developers: number;
  project_managers: number;
  qa: number;
  years_experience: number;
  founded_year: number;
  technologies: string;
  platforms_supported: string;
  tools: string;
  certifications: string;
  qa_practices: string;
  clients_served: string;
  other_locations: string;
  avg_rate: string;
  cost_model: string;
  payment_terms: string;
  negotiable: boolean;
  security_policies: string;
  infrastructure: string;
  data_retention_policy: string;
}

const ProfilePage = () => {
  const [profileData, setProfileData] = useState<ProfileData>({
    company_name: '',
    contact_name: '',
    email: '',
    phone: '',
    website: '',
    industry: '',
    head_office_address: '',
    total_employees: 0,
    developers: 0,
    project_managers: 0,
    qa: 0,
    years_experience: 0,
    founded_year: new Date().getFullYear(),
    technologies: '',
    platforms_supported: '',
    tools: '',
    certifications: '',
    qa_practices: '',
    clients_served: '',
    other_locations: '',
    avg_rate: '',
    cost_model: '',
    payment_terms: '',
    negotiable: false,
    security_policies: '',
    infrastructure: '',
    data_retention_policy: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isExisting, setIsExisting] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('access_token');
      if (!token) {
        navigate('/login');
        return;
      }
      loadProfile();
    };

    checkAuth();
  }, [navigate]);

  const loadProfile = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) return;

      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error loading profile:', error);
        return;
      }

      if (profile) {
        setProfileData({
          company_name: profile.company_name || '',
          contact_name: profile.contact_name || '',
          email: profile.email || '',
          phone: profile.phone || '',
          website: profile.website || '',
          industry: profile.industry || '',
          head_office_address: profile.head_office_address || '',
          total_employees: profile.total_employees || 0,
          developers: profile.developers || 0,
          project_managers: profile.project_managers || 0,
          qa: profile.qa || 0,
          years_experience: profile.years_experience || 0,
          founded_year: profile.founded_year || new Date().getFullYear(),
          technologies: Array.isArray(profile.technologies) ? profile.technologies.join(', ') : profile.technologies || '',
          platforms_supported: Array.isArray(profile.platforms_supported) ? profile.platforms_supported.join(', ') : profile.platforms_supported || '',
          tools: Array.isArray(profile.tools) ? profile.tools.join(', ') : profile.tools || '',
          certifications: Array.isArray(profile.certifications) ? profile.certifications.join(', ') : profile.certifications || '',
          qa_practices: Array.isArray(profile.qa_practices) ? profile.qa_practices.join(', ') : profile.qa_practices || '',
          clients_served: Array.isArray(profile.clients_served) ? profile.clients_served.join(', ') : profile.clients_served || '',
          other_locations: Array.isArray(profile.other_locations) ? profile.other_locations.join(', ') : profile.other_locations || '',
          avg_rate: profile.avg_rate || '',
          cost_model: profile.cost_model || '',
          payment_terms: profile.payment_terms || '',
          negotiable: profile.negotiable || false,
          security_policies: profile.security_policies || '',
          infrastructure: profile.infrastructure || '',
          data_retention_policy: profile.data_retention_policy || ''
        });
        setIsExisting(true);
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'number') {
      const numValue = parseInt(value) || 0;
      
      // Validate negative numbers for numeric fields
      if (numValue < 0) {
        toast({
          title: "Invalid Value",
          description: "Value must be positive.",
          variant: "destructive",
        });
        return;
      }
      
      setProfileData(prev => ({
        ...prev,
        [name]: numValue
      }));
    } else {
      setProfileData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User not authenticated');

      // Convert text fields to arrays for database storage
      const convertToArray = (value: string) => {
        if (!value || value.trim() === '') return [];
        return value.split(',').map(item => item.trim()).filter(item => item.length > 0);
      };

      const sanitizedData = {
        ...profileData,
        technologies: convertToArray(profileData.technologies),
        platforms_supported: convertToArray(profileData.platforms_supported),
        tools: convertToArray(profileData.tools),
        certifications: convertToArray(profileData.certifications),
        qa_practices: convertToArray(profileData.qa_practices),
        clients_served: convertToArray(profileData.clients_served),
        other_locations: convertToArray(profileData.other_locations),
      };

      const profilePayload = {
        user_id: userId,
        ...sanitizedData,
        updated_at: new Date().toISOString()
      };

      if (isExisting) {
        const { error } = await supabase
          .from('user_profiles')
          .update(profilePayload)
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_profiles')
          .insert([{
            ...profilePayload,
            created_at: new Date().toISOString()
          }]);

        if (error) throw error;
      }

      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully saved.",
      });

      navigate('/dashboard');
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast({
        title: "Error",
        description: "Failed to save profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 min-h-screen">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4 gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
            Company Profile
          </h1>
          <p className="text-gray-600 text-lg">
            Complete your company information to enable auto-fill features for RFP responses.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Building2 className="h-6 w-6 text-primary" />
                Basic Information
              </CardTitle>
              <CardDescription>
                Essential company details and contact information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="company_name">Company Name *</Label>
                  <Input
                    id="company_name"
                    name="company_name"
                    value={profileData.company_name}
                    onChange={handleInputChange}
                    required
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_name">Contact Name *</Label>
                  <Input
                    id="contact_name"
                    name="contact_name"
                    value={profileData.contact_name}
                    onChange={handleInputChange}
                    required
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={profileData.email}
                    onChange={handleInputChange}
                    required
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    name="phone"
                    value={profileData.phone}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    name="website"
                    value={profileData.website}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    name="industry"
                    value={profileData.industry}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="head_office_address">Head Office Address</Label>
                <Textarea
                  id="head_office_address"
                  name="head_office_address"
                  value={profileData.head_office_address}
                  onChange={handleInputChange}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Company Size & Experience */}
          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80">
            <CardHeader>
              <CardTitle>Company Size & Experience</CardTitle>
              <CardDescription>
                Information about your team size and experience
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="total_employees">Total Employees</Label>
                  <Input
                    id="total_employees"
                    name="total_employees"
                    type="number"
                    value={profileData.total_employees}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="developers">Specialist Staff</Label>
                  <Input
                    id="developers"
                    name="developers"
                    type="number"
                    value={profileData.developers}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="project_managers">Project Managers</Label>
                  <Input
                    id="project_managers"
                    name="project_managers"
                    type="number"
                    value={profileData.project_managers}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qa">Support/Operations Team</Label>
                  <Input
                    id="qa"
                    name="qa"
                    type="number"
                    value={profileData.qa}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="years_experience">Years of Experience</Label>
                  <Input
                    id="years_experience"
                    name="years_experience"
                    type="number"
                    value={profileData.years_experience}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="founded_year">Founded Year</Label>
                  <Input
                    id="founded_year"
                    name="founded_year"
                    type="number"
                    value={profileData.founded_year}
                    onChange={handleInputChange}
                    className="h-12"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Core Capabilities */}
          <Card className="border-0 shadow-xl backdrop-blur-sm bg-white/80">
            <CardHeader>
              <CardTitle>Core Capabilities</CardTitle>
              <CardDescription>
                List your core capabilities, tools, and certifications (comma-separated). Special characters, spaces, and version numbers are supported.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="technologies">Core Capabilities</Label>
                <Textarea
                  id="technologies"
                  name="technologies"
                  value={profileData.technologies}
                  onChange={handleInputChange}
                  placeholder="Software Development, Data Analysis, Digital Marketing, Project Management, etc."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="platforms_supported">Platforms Supported</Label>
                <Textarea
                  id="platforms_supported"
                  name="platforms_supported"
                  value={profileData.platforms_supported}
                  onChange={handleInputChange}
                  placeholder="Web, Mobile, Desktop, Cloud, etc."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tools">Tools & Methods</Label>
                <Textarea
                  id="tools"
                  name="tools"
                  value={profileData.tools}
                  onChange={handleInputChange}
                  placeholder="Microsoft Office Suite, Slack, Trello, Agile Methodology, SCRUM, etc."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="certifications">Certifications</Label>
                <Textarea
                  id="certifications"
                  name="certifications"
                  value={profileData.certifications}
                  onChange={handleInputChange}
                  placeholder="AWS Certified, PMP, Scrum Master, etc."
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/dashboard')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default ProfilePage;
