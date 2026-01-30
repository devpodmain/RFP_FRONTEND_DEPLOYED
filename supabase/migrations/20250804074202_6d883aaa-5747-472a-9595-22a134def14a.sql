-- Add unique constraint on user_id if it doesn't exist
ALTER TABLE user_profiles ADD CONSTRAINT user_profiles_user_id_unique UNIQUE (user_id);

-- Now safely create the admin profile
INSERT INTO user_profiles (user_id, email)
SELECT id, email 
FROM auth.users 
WHERE email = 'devpodmain@gmail.com'
ON CONFLICT (user_id) DO UPDATE SET email = 'devpodmain@gmail.com';