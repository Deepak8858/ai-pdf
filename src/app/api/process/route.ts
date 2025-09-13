import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getFileFromStorage } from '@/lib/storage'
import { extractTextFromPDF, splitTextIntoChunks } from '@/lib/pdf-processing'
import { storeDocumentEmbedding } from '@/lib/pinecone'
import { clerkIdToUuid } from '@/lib/user-management'

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Convert Clerk user ID to UUID for database
    const dbUserId = clerkIdToUuid(userId)

    console.log('🔄 Processing request from user:', userId, '-> DB ID:', dbUserId)

    const { documentId } = await request.json()

    if (!documentId) {
      console.log('❌ No document ID provided')
      return NextResponse.json({ error: 'Document ID required' }, { status: 400 })
    }

    console.log('🔍 Processing document ID:', documentId)

    // Get document from database
    let { data: document, error: docError } = await supabaseAdmin
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', dbUserId)
      .single()

    if (docError || !document) {
      console.log('❌ Document not found with UUID user_id. Trying with raw Clerk ID...')
      // Fallback: try with raw Clerk ID for backwards compatibility
      const { data: docFallback, error: fallbackError } = await supabaseAdmin
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .eq('user_id', userId)
        .single()
      
      if (fallbackError || !docFallback) {
        console.log('❌ Document not found with either UUID or Clerk ID')
        return NextResponse.json({ error: 'Document not found' }, { status: 404 })
      }
      
      console.log('✅ Found document with raw Clerk ID, will use it')
      document = docFallback
    }

    if (!['PENDING', 'FAILED'].includes(document.upload_status)) {
      return NextResponse.json({ error: 'Document already processed or processing' }, { status: 400 })
    }

    // Update status to processing
    await supabaseAdmin
      .from('documents')
      .update({ upload_status: 'PROCESSING' })
      .eq('id', documentId)

    try {
      // Get file from storage
      console.log('📁 Attempting to download file:', document.file_key)
      const fileResult = await getFileFromStorage(document.file_key)
      
      if (!fileResult.success || !fileResult.data) {
        console.error('File not found in storage, marking as failed:', document.file_key)
        
        // Update document status to failed since file doesn't exist
        await supabaseAdmin
          .from('documents')
          .update({ upload_status: 'FAILED' })
          .eq('id', documentId)
        
        return NextResponse.json({ 
          error: 'File not found in storage. Document marked as failed.',
          suggestion: 'Please re-upload the document.'
        }, { status: 404 })
      }

      // Extract text from PDF
      console.log('Processing PDF:', document.file_name)
      const result = await extractTextFromPDF(fileResult.data)
      
      console.log(`Extracted text from ${result.metadata.pageCount} pages`)

      // Store document chunks for chat functionality
      console.log('Storing document chunks...')
      const chunks: any[] = []
      
      for (const page of result.pages) {
        if (page.text.trim()) {
          // Split page text into smaller chunks for better chat context
          const pageChunks = splitTextIntoChunks(page.text, 800) // 800 chars per chunk
          
          for (let i = 0; i < pageChunks.length; i++) {
            chunks.push({
              document_id: documentId,
              chunk_index: chunks.length,
              content: pageChunks[i],
              metadata: {
                page_number: page.pageNumber,
                chunk_in_page: i,
                total_chunks_in_page: pageChunks.length
              }
            })
          }
        }
      }

      // Store all chunks
      if (chunks.length > 0) {
        const { error: chunksError } = await supabaseAdmin
          .from('document_chunks')
          .insert(chunks)
        
        if (chunksError) {
          console.error('Error storing document chunks:', chunksError)
        } else {
          console.log(`Stored ${chunks.length} text chunks`)
        }
      }

      // Store text content and generate embeddings for each page
      let processedPages = 0
      for (const page of result.pages) {
        if (page.text.trim()) {
          try {
            console.log(`Generating embedding for page ${page.pageNumber}...`)
            await storeDocumentEmbedding(documentId, page.pageNumber, page.text, {
              userId: dbUserId,
              fileName: document.file_name,
            })
            processedPages++
          } catch (error) {
            console.error(`Failed to generate embedding for page ${page.pageNumber}:`, error)
          }
        }
      }

      // Update document status to success
      await supabaseAdmin
        .from('documents')
        .update({ 
          upload_status: 'SUCCESS',
          page_count: result.metadata.pageCount
        })
        .eq('id', documentId)

      console.log(`✅ Successfully processed document: ${processedPages} pages with embeddings`)

      return NextResponse.json({
        success: true,
        message: 'Document processed successfully',
        pageCount: result.metadata.pageCount,
        processedPages
      })

    } catch (error) {
      console.error('Processing failed:', error)
      
      // Update status to failed
      await supabaseAdmin
        .from('documents')
        .update({ upload_status: 'FAILED' })
        .eq('id', documentId)

      throw error
    }

  } catch (error) {
    console.error('Process document error:', error)
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    return NextResponse.json({ 
      error: process.env.NODE_ENV === 'development' 
        ? `Processing failed: ${errorMessage}` 
        : 'Processing failed'
    }, { status: 500 })
  }
}
