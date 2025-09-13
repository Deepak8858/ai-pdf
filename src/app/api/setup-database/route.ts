import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 Setting up database tables for chat and summary features...')

    // Create chat_history table
    const { error: chatError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS chat_history (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id UUID NOT NULL,
          document_id UUID NOT NULL,
          user_message TEXT NOT NULL,
          assistant_message TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    })

    if (chatError && !chatError.message.includes('already exists')) {
      console.error('Error creating chat_history table:', chatError)
    } else {
      console.log('✅ chat_history table ready')
    }

    // Create document_summaries table
    const { error: summaryError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS document_summaries (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id UUID NOT NULL,
          document_id UUID NOT NULL,
          summary_type VARCHAR(50) NOT NULL,
          summary_content TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(document_id, summary_type)
        );
      `
    })

    if (summaryError && !summaryError.message.includes('already exists')) {
      console.error('Error creating document_summaries table:', summaryError)
    } else {
      console.log('✅ document_summaries table ready')
    }

    // Create document_chunks table
    const { error: chunksError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS document_chunks (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          document_id UUID NOT NULL,
          chunk_index INTEGER NOT NULL,
          content TEXT NOT NULL,
          metadata JSONB DEFAULT '{}',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    })

    if (chunksError && !chunksError.message.includes('already exists')) {
      console.error('Error creating document_chunks table:', chunksError)
    } else {
      console.log('✅ document_chunks table ready')
    }

    // Create indexes
    await supabaseAdmin.rpc('exec_sql', {
      sql: `
        CREATE INDEX IF NOT EXISTS idx_chat_history_document_id ON chat_history(document_id);
        CREATE INDEX IF NOT EXISTS idx_document_summaries_document_id ON document_summaries(document_id);
        CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON document_chunks(document_id);
      `
    })

    console.log('🎉 Database setup completed successfully!')

    return NextResponse.json({ 
      success: true, 
      message: 'Database tables created successfully' 
    })

  } catch (error) {
    console.error('💥 Database setup failed:', error)
    return NextResponse.json({ 
      error: 'Failed to set up database tables',
      details: error 
    }, { status: 500 })
  }
}
