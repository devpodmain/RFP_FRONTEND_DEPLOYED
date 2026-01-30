import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Plus, Save, Trash2 } from 'lucide-react';
import Layout from '@/components/Layout';

interface PlanDefinition {
  id: string;
  plan_name: string;
  price_usd: number;
  duration_days: number | null;
  rfp_daily_limit: number | null;
  description: string | null;
  updated_at: string;
}

const AdminPlanDashboard = () => {
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [newPlan, setNewPlan] = useState<Partial<PlanDefinition>>({
    plan_name: '',
    price_usd: 0,
    duration_days: 30,
    rfp_daily_limit: 1,
    description: ''
  });
  const [showNewPlanForm, setShowNewPlanForm] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    checkAuthAndLoadPlans();
  }, []);

  const checkAuthAndLoadPlans = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.user) {
        navigate('/login');
        return;
      }

      // Check if user is authorized - simple email check
      if (!session.user.email || session.user.email !== 'devpodmain@gmail.com') {
        setIsAuthorized(false);
        setLoading(false);
        return;
      }

      setIsAuthorized(true);
      await loadPlans();
    } catch (error) {
      console.error('Auth check error:', error);
      setIsAuthorized(false);
    } finally {
      setLoading(false);
    }
  };

  const loadPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('plan_definitions')
        .select('*')
        .order('plan_name');

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error loading plans:', error);
      toast({
        title: "Error",
        description: "Failed to load plans",
        variant: "destructive",
      });
    }
  };

  const savePlan = async (plan: PlanDefinition) => {
    try {
      const { error } = await supabase
        .from('plan_definitions')
        .update({
          plan_name: plan.plan_name,
          price_usd: plan.price_usd,
          duration_days: plan.duration_days,
          rfp_daily_limit: plan.rfp_daily_limit,
          description: plan.description,
        })
        .eq('id', plan.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Plan updated successfully",
      });

      await loadPlans();
    } catch (error) {
      console.error('Error saving plan:', error);
      toast({
        title: "Error",
        description: "Failed to save plan",
        variant: "destructive",
      });
    }
  };

  const createNewPlan = async () => {
    try {
      const { error } = await supabase
        .from('plan_definitions')
        .insert([{
          plan_name: newPlan.plan_name,
          price_usd: newPlan.price_usd || 0,
          duration_days: newPlan.duration_days,
          rfp_daily_limit: newPlan.rfp_daily_limit,
          description: newPlan.description,
        }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "New plan created successfully",
      });

      setNewPlan({
        plan_name: '',
        price_usd: 0,
        duration_days: 30,
        rfp_daily_limit: 1,
        description: ''
      });
      setShowNewPlanForm(false);
      await loadPlans();
    } catch (error) {
      console.error('Error creating plan:', error);
      toast({
        title: "Error",
        description: "Failed to create plan",
        variant: "destructive",
      });
    }
  };

  const deletePlan = async (planId: string) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    try {
      const { error } = await supabase
        .from('plan_definitions')
        .delete()
        .eq('id', planId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Plan deleted successfully",
      });

      await loadPlans();
    } catch (error) {
      console.error('Error deleting plan:', error);
      toast({
        title: "Error",
        description: "Failed to delete plan",
        variant: "destructive",
      });
    }
  };

  const updatePlan = (planId: string, field: keyof PlanDefinition, value: any) => {
    setPlans(plans.map(plan => 
      plan.id === planId 
        ? { ...plan, [field]: value }
        : plan
    ));
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  if (isAuthorized === false) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Card className="w-96">
            <CardHeader>
              <CardTitle className="text-center">Access Denied</CardTitle>
              <CardDescription className="text-center">
                You are not authorized to access this admin panel.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button onClick={() => navigate('/dashboard')}>
                Return to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Plan Management</h1>
            <p className="text-muted-foreground">Manage subscription plans and pricing</p>
          </div>
          <Button 
            onClick={() => setShowNewPlanForm(!showNewPlanForm)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add New Plan
          </Button>
        </div>

        {/* Pricing System Explanation */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-800">💡 How the Pricing System Works</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-blue-700">
            <div className="space-y-3">
              <div>
                <strong>USD Cents System:</strong> All prices are stored in USD cents (not dollars). 
                <br />Example: 2900 cents = $29.00 USD
              </div>
              <div>
                <strong>Stripe Integration:</strong> Stripe processes payments in the exact USD amount stored.
                <br />Example: 2900 cents gets sent to Stripe as $29.00 USD
              </div>
              <div>
                <strong>Display Logic:</strong> 
                <ul className="list-disc ml-4 mt-2">
                  <li>Frontend divides cents by 100 to show USD amount</li>
                  <li>All prices displayed in USD for consistency</li>
                  <li>Enterprise plan shows "Contact for pricing" instead of price</li>
                </ul>
              </div>
              <div className="bg-white p-3 rounded border-l-4 border-blue-400">
                <strong>Quick Reference:</strong>
                <br />• 0 cents = Free
                <br />• 2900 cents = $29 USD
                <br />• 10000 cents = $100 USD
              </div>
            </div>
          </CardContent>
        </Card>

        {showNewPlanForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Create New Plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="new-plan-name">Plan Name</Label>
                  <Input
                    id="new-plan-name"
                    value={newPlan.plan_name}
                    onChange={(e) => setNewPlan({...newPlan, plan_name: e.target.value})}
                    placeholder="Enter plan name"
                  />
                </div>
                <div>
                  <Label htmlFor="new-price">Price (USD cents)</Label>
                  <Input
                    id="new-price"
                    type="number"
                    value={newPlan.price_usd}
                    onChange={(e) => setNewPlan({...newPlan, price_usd: parseInt(e.target.value) || 0})}
                    placeholder="2900"
                  />
                </div>
                <div>
                  <Label htmlFor="new-duration">Duration (days)</Label>
                  <Input
                    id="new-duration"
                    type="number"
                    value={newPlan.duration_days || ''}
                    onChange={(e) => setNewPlan({...newPlan, duration_days: parseInt(e.target.value) || null})}
                    placeholder="30"
                  />
                </div>
                <div>
                  <Label htmlFor="new-limit">RFP Daily Limit</Label>
                  <Input
                    id="new-limit"
                    type="number"
                    value={newPlan.rfp_daily_limit || ''}
                    onChange={(e) => setNewPlan({...newPlan, rfp_daily_limit: parseInt(e.target.value) || null})}
                    placeholder="5"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="new-description">Description</Label>
                <Textarea
                  id="new-description"
                  value={newPlan.description || ''}
                  onChange={(e) => setNewPlan({...newPlan, description: e.target.value})}
                  placeholder="Plan description"
                  rows={3}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={createNewPlan}>Create Plan</Button>
                <Button variant="outline" onClick={() => setShowNewPlanForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id} className="relative">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <Label htmlFor={`plan-name-${plan.id}`}>Plan Name</Label>
                    <Input
                      id={`plan-name-${plan.id}`}
                      value={plan.plan_name}
                      onChange={(e) => updatePlan(plan.id, 'plan_name', e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deletePlan(plan.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor={`price-${plan.id}`}>Price (USD cents)</Label>
                    <Input
                      id={`price-${plan.id}`}
                      type="number"
                      value={plan.price_usd}
                      onChange={(e) => updatePlan(plan.id, 'price_usd', parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`duration-${plan.id}`}>Duration (days)</Label>
                    <Input
                      id={`duration-${plan.id}`}
                      type="number"
                      value={plan.duration_days || ''}
                      onChange={(e) => updatePlan(plan.id, 'duration_days', parseInt(e.target.value) || null)}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor={`limit-${plan.id}`}>RFP Daily Limit</Label>
                  <Input
                    id={`limit-${plan.id}`}
                    type="number"
                    value={plan.rfp_daily_limit || ''}
                    onChange={(e) => updatePlan(plan.id, 'rfp_daily_limit', parseInt(e.target.value) || null)}
                  />
                </div>
                <div>
                  <Label htmlFor={`description-${plan.id}`}>Description</Label>
                  <Textarea
                    id={`description-${plan.id}`}
                    value={plan.description || ''}
                    onChange={(e) => updatePlan(plan.id, 'description', e.target.value)}
                    rows={3}
                  />
                </div>
                <Button 
                  onClick={() => savePlan(plan)}
                  className="w-full flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {plans.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No plans found. Create your first plan above.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default AdminPlanDashboard;