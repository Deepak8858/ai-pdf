import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { clerkIdToUuid } from '@/lib/user-management'
import { generatePresignedUrl } from '@/lib/storage'

interface Params {
  id: string
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<Params> }
) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

  const supabase = await createServerSupabaseClient()
  const { id } = await params
  const dbUserId = clerkIdToUuid(userId)

    // Get document to verify ownership
    let { data: document, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .eq('user_id', dbUserId)
      .single()

    if (error || !document) {
      // Fallback: try with raw Clerk ID for backwards compatibility
      const { data: docFallback, error: fallbackError } = await supabase
        .from('documents')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .single()
      
      if (fallbackError || !docFallback) {
        return NextResponse.json({ error: 'Document not found' }, { status: 404 })
      }
      
      document = docFallback
    }    if (document.upload_status !== 'SUCCESS') {
      return NextResponse.json({ 
        error: 'Document is not ready for download' 
      }, { status: 400 })
    }

    // Generate presigned URL for download
    const downloadUrl = await generatePresignedUrl(document.file_key, 3600) // 1 hour expiry

    if (!downloadUrl) {
      return NextResponse.json({ error: 'Failed to generate download URL' }, { status: 500 })
    }

    return NextResponse.redirect(downloadUrl)

  } catch (error) {
    console.error('Document download error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
