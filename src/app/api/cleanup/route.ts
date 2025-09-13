import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Use Clerk user ID directly as TEXT in database
    const dbUserId = userId

    console.log('🧹 Cleaning up old documents for user:', userId, '-> DB ID:', dbUserId)

    // Delete all documents with PENDING or FAILED status to start fresh
    const { error } = await supabaseAdmin
      .from('documents')
      .delete()
      .eq('user_id', dbUserId)
      .in('upload_status', ['PENDING', 'FAILED'])

    if (error) {
      console.error('Failed to cleanup documents:', error)
      return NextResponse.json({ error: 'Failed to cleanup documents' }, { status: 500 })
    }

    console.log('✅ Cleanup completed successfully')

    return NextResponse.json({
      success: true,
      message: 'Old documents cleaned up successfully'
    })

  } catch (error) {
    console.error('Cleanup error:', error)
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    return NextResponse.json({ 
      error: process.env.NODE_ENV === 'development' 
        ? `Cleanup failed: ${errorMessage}` 
        : 'Cleanup failed'
    }, { status: 500 })
  }
}
