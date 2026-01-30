-- Ensure the user profile has the correct email for admin access
-- Check current user profiles
SELECT 
  up.id,
  up.user_id, 
  up.email as profile_email,
  au.email as auth_email,
  au.id as auth_id
FROM user_profiles up
FULL OUTER JOIN auth.users au ON up.user_id = au.id
WHERE au.email = 'devpodmain@gmail.com' OR up.email = 'devpodmain@gmail.com';

-- Update or insert the profile for the admin user if needed
INSERT INTO user_profiles (user_id, email)
SELECT id, email 
FROM auth.users 
WHERE email = 'devpodmain@gmail.com'
ON CONFLICT (user_id) 
DO UPDATE SET email = EXCLUDED.email;