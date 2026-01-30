-- Enable RLS on all public tables that are missing it
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;  
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

-- Create missing RLS policies for users table
CREATE POLICY "Users can view their own data" ON public.users
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert their own data" ON public.users
FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own data" ON public.users
FOR UPDATE USING (auth.uid() = id);

-- Create missing RLS policies for answers table
CREATE POLICY "Users can view answers for their documents" ON public.answers
FOR SELECT USING (
  document_id IN (
    SELECT id FROM public.documents 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert answers for their documents" ON public.answers
FOR INSERT WITH CHECK (
  document_id IN (
    SELECT id FROM public.documents 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update answers for their documents" ON public.answers
FOR UPDATE USING (
  document_id IN (
    SELECT id FROM public.documents 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete answers for their documents" ON public.answers
FOR DELETE USING (
  document_id IN (
    SELECT id FROM public.documents 
    WHERE user_id = auth.uid()
  )
);