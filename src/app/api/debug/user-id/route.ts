import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { clerkIdToUuid } from '@/lib/user-management'

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const dbUserId = clerkIdToUuid(userId)

    // Get some documents to check user_id values
    const { data: documents, error } = await supabaseAdmin
      .from('documents')
      .select('id, user_id, file_name')
      .limit(10)

    return NextResponse.json({
      clerkUserId: userId,
      convertedUuid: dbUserId,
      documents: documents || [],
      error: error?.message || null
    })
  } catch (error) {
    console.error('Debug user ID error:', error)
    return NextResponse.json(
      { error: 'Failed to debug user ID' },
      { status: 500 }
    )
  }
}
