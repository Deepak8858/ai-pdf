import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()

    // Allow anonymous access in development when explicitly enabled
    const allowAnon = process.env.NODE_ENV === 'development' && process.env.ALLOW_ANON === '1'
    if (!userId && !allowAnon) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Use Clerk user ID directly (stored as TEXT in DB). If anon allowed, skip filtering by user.
    const dbUserId = userId || null

    // Use admin client to bypass RLS issues
    const supabase = supabaseAdmin

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    let query = supabase
      .from('documents')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    // Only filter by user when authenticated
    if (dbUserId) {
      query = query.eq('user_id', dbUserId)
    }

    // Apply filters
    if (status && status !== 'all') {
      query = query.eq('upload_status', status.toUpperCase())
    }

    if (search) {
      query = query.ilike('file_name', `%${search}%`)
    }

    // Apply pagination
    const from = (page - 1) * limit
    const to = from + limit - 1
    query = query.range(from, to)

    const { data: documents, error, count } = await query

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: documents || [],
      meta: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    })

  } catch (error) {
    console.error('Documents fetch error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
