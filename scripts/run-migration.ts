import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function runMigration() {
  try {
    console.log('Running user_subscriptions table migration...')
    
    // Read the migration file
    const migrationPath = path.join(process.cwd(), 'database', 'migrations', '003_create_user_subscriptions.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    // Execute the migration
    const { data, error } = await supabase.rpc('exec_sql', { sql: migrationSQL })
    
    if (error) {
      console.error('Migration failed:', error)
      return
    }
    
    console.log('✅ Migration completed successfully!')
    console.log('user_subscriptions table created')
    
  } catch (error) {
    console.error('Error running migration:', error)
  }
}

runMigration()
