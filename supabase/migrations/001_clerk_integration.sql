-- Database migration for Clerk-Supabase integration with Row Level Security
-- This script should be run in your Supabase SQL editor

-- Enable RLS on users table
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;

-- Create policy for users table - users can only see their own record
CREATE POLICY "Users can view their own record"
ON "users" FOR SELECT
TO authenticated
USING ((SELECT auth.jwt()->>'sub') = id);

CREATE POLICY "Users can update their own record"
ON "users" FOR UPDATE
TO authenticated
USING ((SELECT auth.jwt()->>'sub') = id);

-- Enable RLS on documents table (if not already enabled)
ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view their own documents" ON "documents";
DROP POLICY IF EXISTS "Users can insert their own documents" ON "documents";
DROP POLICY IF EXISTS "Users can update their own documents" ON "documents";
DROP POLICY IF EXISTS "Users can delete their own documents" ON "documents";

-- Create policies for documents table using Clerk JWT structure
CREATE POLICY "Users can view their own documents"
ON "documents" FOR SELECT
TO authenticated
USING ((SELECT auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can insert their own documents"
ON "documents" FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can update their own documents"
ON "documents" FOR UPDATE
TO authenticated
USING ((SELECT auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can delete their own documents"
ON "documents" FOR DELETE
TO authenticated
USING ((SELECT auth.jwt()->>'sub') = user_id);

-- Create function to get current user ID from Clerk JWT
CREATE OR REPLACE FUNCTION get_clerk_user_id()
RETURNS TEXT AS $$
BEGIN
  RETURN (SELECT auth.jwt()->>'sub');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to automatically set user_id for documents
CREATE OR REPLACE FUNCTION set_document_user_id()
RETURNS TRIGGER AS $$
BEGIN
  -- Set user_id from Clerk JWT if not already set
  IF NEW.user_id IS NULL THEN
    NEW.user_id := get_clerk_user_id();
  END IF;
  
  -- Ensure the user_id matches the authenticated user
  IF NEW.user_id != get_clerk_user_id() THEN
    RAISE EXCEPTION 'You can only create documents for yourself';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically set user_id
DROP TRIGGER IF EXISTS set_document_user_id_trigger ON documents;
CREATE TRIGGER set_document_user_id_trigger
  BEFORE INSERT ON documents
  FOR EACH ROW
  EXECUTE FUNCTION set_document_user_id();

-- Optional: Create a view for user documents with computed fields
CREATE OR REPLACE VIEW user_documents AS
SELECT 
  d.*,
  CASE 
    WHEN d.upload_status = 'SUCCESS' THEN TRUE
    ELSE FALSE
  END as is_processed
FROM documents d
WHERE d.user_id = get_clerk_user_id();

-- Grant access to the view
GRANT SELECT ON user_documents TO authenticated;
