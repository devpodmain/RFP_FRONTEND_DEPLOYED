-- Phase 2: Implement Proper User Roles System

-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check user roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to get current user role
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS app_role
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role 
  FROM public.user_roles 
  WHERE user_id = auth.uid() 
  LIMIT 1
$$;

-- RLS policies for user_roles table
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Service role can manage all roles"
ON public.user_roles
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Update the plan_definitions policy to use role-based access instead of hardcoded email
DROP POLICY IF EXISTS "admins can manage plans" ON public.plan_definitions;

CREATE POLICY "admins can manage plans"
ON public.plan_definitions
FOR ALL
USING (
  (auth.jwt() ->> 'role' = 'service_role') OR 
  public.has_role(auth.uid(), 'admin')
)
WITH CHECK (
  (auth.jwt() ->> 'role' = 'service_role') OR 
  public.has_role(auth.uid(), 'admin')
);

-- Insert the original admin user (replace the hardcoded email with role-based system)
-- Note: This will need to be updated manually by the user to assign admin role to their account
DO $$
DECLARE
    admin_user_id UUID;
BEGIN
    -- Try to find the user with the admin email
    SELECT id INTO admin_user_id 
    FROM auth.users 
    WHERE email = 'devpodmain@gmail.com' 
    LIMIT 1;
    
    -- If found, assign admin role
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO public.user_roles (user_id, role) 
        VALUES (admin_user_id, 'admin')
        ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
END $$;

-- Add trigger to automatically assign 'user' role to new users
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_assign_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();