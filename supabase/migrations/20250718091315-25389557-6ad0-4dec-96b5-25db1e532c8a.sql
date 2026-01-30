
-- First, let's ensure we have proper authentication setup
-- Enable Row Level Security on users table if not already enabled
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for users table to allow users to see their own data
CREATE POLICY "Users can view their own data" ON public.users
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert their own data" ON public.users
FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own data" ON public.users
FOR UPDATE USING (auth.uid() = id);

-- Now let's fix the user_profiles table RLS policies
-- Drop existing policy and create new ones that work with Supabase Auth
DROP POLICY IF EXISTS "Users can access their own profile" ON public.user_profiles;

-- Create new RLS policies for user_profiles that properly work with Supabase Auth
CREATE POLICY "Users can view their own profile" ON public.user_profiles
FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert their own profile" ON public.user_profiles
FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update their own profile" ON public.user_profiles
FOR UPDATE USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete their own profile" ON public.user_profiles
FOR DELETE USING (auth.uid()::text = user_id);

-- Fix documents table RLS to work with Supabase Auth
DROP POLICY IF EXISTS "User can access own documents" ON public.documents;

CREATE POLICY "Users can view their own documents" ON public.documents
FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert their own documents" ON public.documents
FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update their own documents" ON public.documents
FOR UPDATE USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete their own documents" ON public.documents
FOR DELETE USING (auth.uid()::text = user_id);

-- Fix questions table RLS
DROP POLICY IF EXISTS "User can access questions via their documents" ON public.questions;

CREATE POLICY "Users can access questions via their documents" ON public.questions
FOR ALL USING (
  document_id IN (
    SELECT id FROM public.documents 
    WHERE user_id = auth.uid()::text
  )
);
