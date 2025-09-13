import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function createUserSubscriptionsTable() {
  try {
    console.log('Creating user_subscriptions table...')
    
    const { error } = await supabase.rpc('exec_sql', {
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
        DROP POLICY IF EXISTS "Users can only see their own subscriptions" ON user_subscriptions;
        CREATE POLICY "Users can only see their own subscriptions" ON user_subscriptions
        FOR SELECT USING (auth.uid()::text = user_id);

        -- Create policy for service role to manage all subscriptions (for webhooks)
        DROP POLICY IF EXISTS "Service role can manage all subscriptions" ON user_subscriptions;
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

        DROP TRIGGER IF EXISTS update_user_subscriptions_updated_at ON user_subscriptions;
        CREATE TRIGGER update_user_subscriptions_updated_at BEFORE UPDATE
        ON user_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      `
    })
    
    if (error) {
      console.error('Failed to create table:', error)
      return
    }
    
    console.log('✅ user_subscriptions table created successfully!')
    
  } catch (error) {
    console.error('Error creating table:', error)
  }
}

createUserSubscriptionsTable()
