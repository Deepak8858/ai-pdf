import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getFileFromStorage, uploadFileToStorage } from '@/lib/storage'
import { extractTextFromPDF } from '@/lib/pdf-processing'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const documentId = params.id

    // Get document from database
    const { data: document, error: dbError } = await supabaseAdmin
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', userId)
      .single()

    if (dbError || !document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    // Get file content from storage
    const downloadResult = await getFileFromStorage(document.file_key)
    
    if (!downloadResult.success || !downloadResult.data) {
      return NextResponse.json({ 
        error: 'Failed to download document file' 
      }, { status: 500 })
    }

    // Extract text from PDF
    try {
      const pdfResult = await extractTextFromPDF(downloadResult.data)
      const fullText = pdfResult.pages.map(page => page.text).join('\n\n')
      
      return NextResponse.json({
        success: true,
        content: fullText,
        metadata: pdfResult.metadata
      })
    } catch (error) {
      console.error('PDF extraction failed:', error)
      return NextResponse.json({ 
        error: 'Failed to extract text from PDF' 
      }, { status: 500 })
    }

  } catch (error) {
    console.error('Get document content error:', error)
    return NextResponse.json({ 
      error: 'Failed to get document content' 
    }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { content } = await request.json()
    const documentId = params.id

    if (!content || typeof content !== 'string') {
      return NextResponse.json({ 
        error: 'Content is required and must be a string' 
      }, { status: 400 })
    }

    // Get document from database
    const { data: document, error: dbError } = await supabaseAdmin
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', userId)
      .single()

    if (dbError || !document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    // For now, we'll store the edited content as metadata
    // In a real implementation, you might want to create a new version
    // or convert the text back to PDF
    const { error: updateError } = await supabaseAdmin
      .from('documents')
      .update({
        ai_summary: content.substring(0, 1000), // Store first 1000 chars as summary
        updated_at: new Date().toISOString()
      })
      .eq('id', documentId)
      .eq('user_id', userId)

    if (updateError) {
      console.error('Failed to update document:', updateError)
      return NextResponse.json({ 
        error: 'Failed to save document changes' 
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Document updated successfully'
    })

  } catch (error) {
    console.error('Update document content error:', error)
    return NextResponse.json({ 
      error: 'Failed to update document content' 
    }, { status: 500 })
  }
}
