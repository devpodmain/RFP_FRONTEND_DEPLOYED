-- Create the plan_definitions table
CREATE TABLE plan_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_name TEXT UNIQUE NOT NULL,
  price_usd INT NOT NULL,
  duration_days INT,
  rfp_daily_limit INT,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE plan_definitions ENABLE ROW LEVEL SECURITY;

-- Add policy to restrict access to devpodmain@gmail.com only
CREATE POLICY "only devpodmain can manage plans"
ON plan_definitions
FOR ALL
TO authenticated
USING (
  auth.uid() = (
    SELECT id FROM auth.users WHERE email = 'devpodmain@gmail.com'
  )
);

-- Insert current plan details based on existing Stripe plans
INSERT INTO plan_definitions (plan_name, price_usd, duration_days, rfp_daily_limit, description) VALUES
('Trial', 0, 7, 1, 'Free trial plan with limited RFP responses'),
('Starter', 2900, 30, 5, 'Basic plan for small businesses'),
('Professional', 9900, 30, 20, 'Professional plan for growing businesses'),
('Enterprise', 29900, 30, 100, 'Enterprise plan for large organizations');

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_plan_definitions_updated_at
BEFORE UPDATE ON plan_definitions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();