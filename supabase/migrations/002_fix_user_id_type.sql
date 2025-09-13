-- Fix user ID column type to accommodate Clerk User IDs
-- Clerk User IDs are strings like "user_31RyO5rfxnQJatMA3Uss0NjrMmy", not UUIDs

-- First, drop the foreign key constraint
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_user_id_fkey;

-- Change the users table id column to TEXT if it's not already
-- This is safe because we're going from UUID to TEXT (more permissive)
DO $$ 
BEGIN 
    -- Check if the column is already TEXT type
    IF (SELECT data_type FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'id') != 'text' THEN
        
        -- Change the column type to TEXT
        ALTER TABLE users ALTER COLUMN id TYPE TEXT;
    END IF;
END $$;

-- Change the documents table user_id column to TEXT if it's not already
DO $$ 
BEGIN 
    -- Check if the column is already TEXT type
    IF (SELECT data_type FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'user_id') != 'text' THEN
        
        -- Change the column type to TEXT
        ALTER TABLE documents ALTER COLUMN user_id TYPE TEXT;
    END IF;
END $$;

-- Recreate the foreign key constraint
ALTER TABLE documents 
ADD CONSTRAINT documents_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Update RLS policies to work with TEXT user IDs
-- Drop existing policies first
DROP POLICY IF EXISTS "Users can view their own record" ON users;
DROP POLICY IF EXISTS "Users can update their own record" ON users;
DROP POLICY IF EXISTS "Users can view their own documents" ON documents;
DROP POLICY IF EXISTS "Users can insert their own documents" ON documents;
DROP POLICY IF EXISTS "Users can update their own documents" ON documents;
DROP POLICY IF EXISTS "Users can delete their own documents" ON documents;

-- Recreate policies with proper TEXT handling
CREATE POLICY "Users can view their own record"
ON users FOR SELECT
TO authenticated
USING (auth.jwt()->>'sub' = id);

CREATE POLICY "Users can update their own record"
ON users FOR UPDATE
TO authenticated
USING (auth.jwt()->>'sub' = id);

CREATE POLICY "Users can view their own documents"
ON documents FOR SELECT
TO authenticated
USING (auth.jwt()->>'sub' = user_id);

CREATE POLICY "Users can insert their own documents"
ON documents FOR INSERT
TO authenticated
WITH CHECK (auth.jwt()->>'sub' = user_id);

CREATE POLICY "Users can update their own documents"
ON documents FOR UPDATE
TO authenticated
USING (auth.jwt()->>'sub' = user_id);

CREATE POLICY "Users can delete their own documents"
ON documents FOR DELETE
TO authenticated
USING (auth.jwt()->>'sub' = user_id);
