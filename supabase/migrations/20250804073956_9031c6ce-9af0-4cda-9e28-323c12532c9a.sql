-- First check if admin user has a profile
SELECT 
  up.id,
  up.user_id, 
  up.email as profile_email,
  au.email as auth_email
FROM user_profiles up
RIGHT JOIN auth.users au ON up.user_id = au.id
WHERE au.email = 'devpodmain@gmail.com';

-- Create profile for admin user if it doesn't exist
DO $$
DECLARE
    admin_user_id uuid;
BEGIN
    -- Get the admin user ID
    SELECT id INTO admin_user_id 
    FROM auth.users 
    WHERE email = 'devpodmain@gmail.com';
    
    -- Insert profile if user exists and doesn't have a profile
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO user_profiles (user_id, email)
        VALUES (admin_user_id, 'devpodmain@gmail.com')
        ON CONFLICT (user_id) DO UPDATE SET email = 'devpodmain@gmail.com';
    END IF;
END $$;