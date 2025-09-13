import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { uploadFileToS3, validateFile, generateFileKey } from '@/lib/storage'
import { getOrCreateUser, getUserDocumentCount, getUserPlanLimits, clerkIdToUuid } from '@/lib/user-management'

export async function POST(request: NextRequest) {
  try {
  const { userId, getToken } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Use admin client to bypass RLS issues
    const supabase = supabaseAdmin

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file
    const validation = validateFile(file)
    if (!validation.isValid) {
      return NextResponse.json({ 
        error: validation.errors.join(', ') 
      }, { status: 400 })
    }

    // Get or create user and check plan limits
    const user = await getOrCreateUser()
    const { maxDocuments } = getUserPlanLimits(user)

    // Count existing documents for this month
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const documentCount = await getUserDocumentCount(startOfMonth)

    // Check plan limits
    if (documentCount >= maxDocuments) {
      return NextResponse.json({ 
        error: 'Monthly upload limit reached. Please upgrade your plan.' 
      }, { status: 403 })
    }

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer())

    // Upload to storage with correct parameters
    const uploadResult = await uploadFileToS3(buffer, file.name, file.type, userId)
    
    if (!uploadResult.success) {
      return NextResponse.json({ error: uploadResult.error }, { status: 500 })
    }
    
    const fileKey = uploadResult.key!

    // Convert Clerk user ID to UUID for database
    const dbUserId = clerkIdToUuid(userId)

    // Create document record
    const { data: document, error: dbError } = await supabase
      .from('documents')
      .insert({
        user_id: dbUserId,
        file_name: file.name,
        file_key: fileKey,
        upload_status: 'PENDING',
        page_count: 0, // Will be updated after processing
      })
      .select()
      .single()

    if (dbError || !document) {
      console.error('Database error:', dbError)
      return NextResponse.json({ error: 'Failed to create document record' }, { status: 500 })
    }

    // Add to processing queue (or process directly if Redis not available)
    let jobId = null
    try {
      // Try to use background processing if available
      if (process.env.REDIS_URL) {
        const { addPDFProcessingJob } = await import('@/workers/pdf-processor')
        const job = await addPDFProcessingJob({
          documentId: document.id,
          fileKey,
          userId: userId,
        })
        jobId = job.id
      } else {
        // Process directly without background jobs
        console.log('Redis not available, processing document directly...')
        
        // Prepare auth headers for internal call so Clerk recognizes the user
        const token = await getToken().catch(() => null)
        const cookie = request.headers.get('cookie')
        const headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (token) headers['Authorization'] = `Bearer ${token}`
        if (cookie) headers['Cookie'] = cookie

        // Trigger direct processing in the background
        fetch(`${request.url.replace('/upload', '/process')}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ documentId: document.id })
        }).catch(error => {
          console.error('Direct processing trigger failed:', error)
        })
      }
    } catch (error) {
      console.log('Background processing not available, will process directly:', error)
      
      // Trigger direct processing as fallback
      try {
        const token = await getToken().catch(() => null)
        const cookie = request.headers.get('cookie')
        const headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (token) headers['Authorization'] = `Bearer ${token}`
        if (cookie) headers['Cookie'] = cookie

        fetch(`${request.url.replace('/upload', '/process')}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ documentId: document.id })
        }).catch(error => {
          console.error('Direct processing fallback failed:', error)
        })
      } catch (fallbackError) {
        console.error('Could not trigger processing:', fallbackError)
      }
    }

    return NextResponse.json({
      success: true,
      documentId: document.id,
      jobId,
      message: 'File uploaded successfully' + (jobId ? ' and queued for processing' : '')
    })

  } catch (error) {
    console.error('Upload error:', error)
    
    // Return more detailed error information in development
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const errorStack = error instanceof Error ? error.stack : undefined
    
    console.error('Detailed error:', {
      message: errorMessage,
      stack: errorStack,
      error: error
    })
    
    return NextResponse.json({ 
      error: process.env.NODE_ENV === 'development' 
        ? `Internal server error: ${errorMessage}` 
        : 'Internal server error'
    }, { status: 500 })
  }
}
