-- Fix RLS policies to work with UUID conversion of Clerk user IDs
-- This ensures that the database RLS policies work with our application's UUID conversion

-- Create function to convert Clerk User ID to UUID format (same as application)
CREATE OR REPLACE FUNCTION clerk_id_to_uuid(clerk_id TEXT)
RETURNS UUID AS $$
DECLARE
  hash_result TEXT;
  uuid_string TEXT;
BEGIN
  -- Create MD5 hash of the Clerk user ID
  hash_result := encode(digest(clerk_id, 'md5'), 'hex');
  
  -- Format as UUID v4
  uuid_string := 
    substring(hash_result from 1 for 8) || '-' ||
    substring(hash_result from 9 for 4) || '-' ||
    '4' || substring(hash_result from 14 for 3) || '-' ||
    '8' || substring(hash_result from 18 for 3) || '-' ||
    substring(hash_result from 21 for 12);
    
  RETURN uuid_string::UUID;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get current user UUID from Clerk JWT
CREATE OR REPLACE FUNCTION get_clerk_user_uuid()
RETURNS UUID AS $$
BEGIN
  RETURN clerk_id_to_uuid((SELECT auth.jwt()->>'sub'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own record" ON users;
DROP POLICY IF EXISTS "Users can update their own record" ON users;
DROP POLICY IF EXISTS "Users can view their own documents" ON documents;
DROP POLICY IF EXISTS "Users can insert their own documents" ON documents;
DROP POLICY IF EXISTS "Users can update their own documents" ON documents;
DROP POLICY IF EXISTS "Users can delete their own documents" ON documents;

-- Check if user_id columns are UUID type, if not convert them
DO $$ 
BEGIN 
    -- Check if users.id is UUID type
    IF (SELECT data_type FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'id') != 'uuid' THEN
        
        -- Drop foreign key constraint temporarily
        ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_user_id_fkey;
        
        -- Change users.id to UUID type
        ALTER TABLE users ALTER COLUMN id TYPE UUID USING clerk_id_to_uuid(id);
        
        -- Change documents.user_id to UUID type
        ALTER TABLE documents ALTER COLUMN user_id TYPE UUID USING clerk_id_to_uuid(user_id);
        
        -- Recreate foreign key constraint
        ALTER TABLE documents 
        ADD CONSTRAINT documents_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Recreate policies with UUID conversion
CREATE POLICY "Users can view their own record"
ON users FOR SELECT
TO authenticated
USING (get_clerk_user_uuid() = id);

CREATE POLICY "Users can update their own record"
ON users FOR UPDATE
TO authenticated
USING (get_clerk_user_uuid() = id);

CREATE POLICY "Users can view their own documents"
ON documents FOR SELECT
TO authenticated
USING (get_clerk_user_uuid() = user_id);

CREATE POLICY "Users can insert their own documents"
ON documents FOR INSERT
TO authenticated
WITH CHECK (get_clerk_user_uuid() = user_id);

CREATE POLICY "Users can update their own documents"
ON documents FOR UPDATE
TO authenticated
USING (get_clerk_user_uuid() = user_id);

CREATE POLICY "Users can delete their own documents"
ON documents FOR DELETE
TO authenticated
USING (get_clerk_user_uuid() = user_id);

-- Update the trigger function to use UUID conversion
CREATE OR REPLACE FUNCTION set_document_user_id()
RETURNS TRIGGER AS $$
BEGIN
  -- Set user_id from Clerk JWT if not already set
  IF NEW.user_id IS NULL THEN
    NEW.user_id := get_clerk_user_uuid();
  END IF;
  
  -- Ensure the user_id matches the authenticated user
  IF NEW.user_id != get_clerk_user_uuid() THEN
    RAISE EXCEPTION 'You can only create documents for yourself';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
