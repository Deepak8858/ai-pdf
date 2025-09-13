import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
    
    console.log('Testing Supabase connection and attempting table creation...')
    
    // Try to create a test record to see if table exists
    const { data, error } = await supabase
      .from('user_subscriptions')
      .select('*')
      .limit(1)
    
    if (error) {
      console.log('Error accessing table (probably doesn\'t exist):', error.message)
      return NextResponse.json({ 
        success: false, 
        tableExists: false,
        error: error.message,
        message: 'Table does not exist. Please create it manually in Supabase dashboard or use SQL editor.'
      })
    }
    
    console.log('✅ user_subscriptions table exists and is accessible!')
    
    return NextResponse.json({ 
      success: true, 
      tableExists: true,
      message: 'user_subscriptions table exists and is accessible',
      data: data || []
    })
    
  } catch (error) {
    console.error('Error testing table:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
    
    console.log('Creating user_subscriptions table...')
    
    return NextResponse.json({ 
      success: false, 
      message: 'Please create the table manually using the SQL editor in your Supabase dashboard',
      sql: `
-- Create user_subscriptions table for Stripe subscription management
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT UNIQUE,
  stripe_price_id TEXT,
  plan TEXT NOT NULL CHECK (plan IN ('free', 'pro', 'plus')),
  status TEXT NOT NULL,
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for efficient user lookup
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON user_subscriptions(user_id);

-- Create index for stripe subscription lookup
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_subscription_id ON user_subscriptions(stripe_subscription_id);

-- Enable Row Level Security
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

-- Create policy for users to only see their own subscriptions
CREATE POLICY "Users can only see their own subscriptions" ON user_subscriptions
FOR SELECT USING (auth.uid()::text = user_id);

-- Create policy for service role to manage all subscriptions (for webhooks)
CREATE POLICY "Service role can manage all subscriptions" ON user_subscriptions
FOR ALL USING (auth.role() = 'service_role');

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_subscriptions_updated_at BEFORE UPDATE
ON user_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      `
    })
    
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}
