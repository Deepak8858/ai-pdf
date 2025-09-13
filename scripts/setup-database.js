const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

async function setupTables() {
  console.log('🚀 Setting up chat and summary tables...');
  
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    // Read the SQL file
    const sqlFile = path.join(process.cwd(), 'setup-chat-tables.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    // Split by semicolons and execute each statement
    const statements = sql.split(';').filter(stmt => stmt.trim().length > 0);
    
    console.log(`📝 Executing ${statements.length} SQL statements...`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i].trim();
      if (statement) {
        console.log(`   ${i + 1}/${statements.length}: ${statement.substring(0, 50)}...`);
        
        const { error } = await supabase.rpc('exec_sql', { 
          sql: statement + ';' 
        });
        
        if (error) {
          console.error(`❌ Error executing statement ${i + 1}:`, error);
          // Continue with other statements
        } else {
          console.log(`   ✅ Statement ${i + 1} executed successfully`);
        }
      }
    }
    
    // Test if tables were created successfully
    console.log('\n🔍 Verifying table creation...');
    
    const { data: chatTest, error: chatError } = await supabase
      .from('chat_history')
      .select('count', { count: 'exact', head: true });
    
    if (chatError) {
      console.error('❌ chat_history table verification failed:', chatError);
    } else {
      console.log('✅ chat_history table created successfully');
    }
    
    const { data: summaryTest, error: summaryError } = await supabase
      .from('document_summaries')
      .select('count', { count: 'exact', head: true });
    
    if (summaryError) {
      console.error('❌ document_summaries table verification failed:', summaryError);
    } else {
      console.log('✅ document_summaries table created successfully');
    }
    
    const { data: chunksTest, error: chunksError } = await supabase
      .from('document_chunks')
      .select('count', { count: 'exact', head: true });
    
    if (chunksError) {
      console.error('❌ document_chunks table verification failed:', chunksError);
    } else {
      console.log('✅ document_chunks table created successfully');
    }
    
    console.log('\n🎉 Database setup completed!');
    console.log('You can now use the chat and summary features.');
    
  } catch (error) {
    console.error('💥 Setup failed:', error);
    process.exit(1);
  }
}

setupTables();
