import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { clerkIdToUuid } from '@/lib/user-management'

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = await createServerSupabaseClient()

    // Get all subscription data for debugging
    const { data: sub, error } = await supabase
      .from('user_subscriptions')
      .select('*').eq('user_id', clerkIdToUuid(userId))
      .maybeSingle()

    return NextResponse.json({
      userId,
      subscription: sub,
      error: error?.message || null,
      debug: true
    })
  } catch (error) {
    console.error('Debug subscription error:', error)
    return NextResponse.json(
      { error: 'Failed to debug subscription' },
      { status: 500 }
    )
  }
}
