import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { clerkIdToUuid } from '@/lib/user-management'
import { getFileFromS3, deleteFileFromS3 } from '@/lib/storage'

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
    }    return NextResponse.json({
      success: true,
      data: document
    })

  } catch (error) {
    console.error('Document fetch error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}

export async function DELETE(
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

    // Get document to verify ownership and get file key
    let { data: document, error: fetchError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .eq('user_id', dbUserId)
      .single()

    if (fetchError || !document) {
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
    }    // Delete from S3
    try {
      await deleteFileFromS3(document.file_key)
    } catch (s3Error) {
      console.error('S3 deletion error:', s3Error)
      // Continue with database deletion even if S3 fails
    }

    // Delete from database
    const { error: deleteError } = await supabase
      .from('documents')
      .delete()
      .eq('id', id)
  .eq('user_id', dbUserId)

    if (deleteError) {
      console.error('Database deletion error:', deleteError)
      return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 })
    }

    // TODO: Delete associated embeddings from Pinecone
    // await pineconeIndex.deleteMany({ filter: { documentId: params.id } })

    return NextResponse.json({
      success: true,
      message: 'Document deleted successfully'
    })

  } catch (error) {
    console.error('Document deletion error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
