import { supabaseAdmin } from '@/lib/supabase';

export async function ensureChatSummaryTables() {
  try {
    // Test if chat_history table exists
    const { data: chatTest, error: chatError } = await supabaseAdmin
      .from('chat_history')
      .select('id')
      .limit(1);

    if (chatError && chatError.code === '42P01') {
      console.log('Creating chat_history table...');
      await supabaseAdmin.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS chat_history (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id UUID NOT NULL,
          document_id UUID NOT NULL,
          user_message TEXT NOT NULL,
          assistant_message TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`
      });
    }

    // Test if document_summaries table exists
    const { data: summaryTest, error: summaryError } = await supabaseAdmin
      .from('document_summaries')
      .select('id')
      .limit(1);

    if (summaryError && summaryError.code === '42P01') {
      console.log('Creating document_summaries table...');
      await supabaseAdmin.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS document_summaries (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id UUID NOT NULL,
          document_id UUID NOT NULL,
          summary_type VARCHAR(50) NOT NULL,
          summary_content TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(document_id, summary_type)
        );`
      });
    }

    // Test if document_chunks table exists
    const { data: chunksTest, error: chunksError } = await supabaseAdmin
      .from('document_chunks')
      .select('id')
      .limit(1);

    if (chunksError && chunksError.code === '42P01') {
      console.log('Creating document_chunks table...');
      await supabaseAdmin.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS document_chunks (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          document_id UUID NOT NULL,
          chunk_index INTEGER NOT NULL,
          content TEXT NOT NULL,
          metadata JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error ensuring tables exist:', error);
    return { success: false, error };
  }
}
