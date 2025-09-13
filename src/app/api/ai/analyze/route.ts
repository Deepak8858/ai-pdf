import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { summarizeDocument, answerQuestion, extractData, translateContent } from '@/lib/ai'
import { getFileFromStorage } from '@/lib/storage'
import { extractTextFromPDF } from '@/lib/pdf-processing'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
  const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

  // Use Clerk userId directly; DB stores TEXT user_id
  const dbUserId = userId
    const { documentId, type, prompt, extractionType, targetLanguage } = await request.json()

    console.log('🔍 AI Analysis request:', { userId: dbUserId, documentId, type, prompt, extractionType, targetLanguage })

    if (!documentId || !type) {
      return NextResponse.json({ 
        error: 'Document ID and analysis type are required' 
      }, { status: 400 })
    }

    // Get document from database
    const { data: document, error: dbError } = await supabaseAdmin
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', dbUserId) // Ensure user owns the document
      .single()

    if (dbError || !document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

  if (document.upload_status !== 'SUCCESS' && document.upload_status !== 'COMPLETED') {
      return NextResponse.json({ 
        error: 'Document is not ready for analysis' 
      }, { status: 400 })
    }

    // Get file content
    const downloadResult = await getFileFromStorage(document.file_key)
    
    if (!downloadResult.success || !downloadResult.data) {
      return NextResponse.json({ 
        error: 'Failed to download document file' 
      }, { status: 500 })
    }
    
    // Extract text from PDF
    let fullText: string;
    try {
      const pdfResult = await extractTextFromPDF(downloadResult.data)
      fullText = pdfResult.pages.map(page => page.text).join('\n\n')
      console.log(`Extracted ${fullText.length} characters from PDF using ${pdfResult.method} method`)
      
      if (fullText.trim().length === 0) {
        throw new Error('No text content found in PDF')
      }
    } catch (pdfError) {
      console.error('PDF extraction failed:', pdfError);
      return NextResponse.json({ 
        error: 'Failed to extract text from PDF. The document may be scanned, encrypted, or corrupted.' 
      }, { status: 500 })
    }

    let result: string

    switch (type) {
      case 'summary':
        result = await summarizeDocument(fullText)
        break
      
      case 'qa':
        if (!prompt) {
          return NextResponse.json({ 
            error: 'Question is required for Q&A analysis' 
          }, { status: 400 })
        }
        result = await answerQuestion(prompt, fullText, documentId)
        break
      
      case 'extract':
        if (!extractionType) {
          return NextResponse.json({ 
            error: 'Extraction type is required' 
          }, { status: 400 })
        }
        result = await extractData(fullText, extractionType)
        break
      
      case 'translate':
        if (!targetLanguage) {
          return NextResponse.json({ 
            error: 'Target language is required for translation' 
          }, { status: 400 })
        }
        result = await translateContent(fullText, targetLanguage)
        break
      
      default:
        return NextResponse.json({ 
          error: 'Invalid analysis type' 
        }, { status: 400 })
    }

    // TODO: Track usage for billing
    // await trackAPIUsage(userId, type, result.length)

    return NextResponse.json({
      success: true,
      result,
      usage: {
        tokensUsed: Math.ceil(result.length / 4), // Rough estimate
        cost: 0.001 // Placeholder
      }
    })

  } catch (error) {
    console.error('AI analysis error:', error)
    return NextResponse.json({ 
      error: 'Analysis failed. Please try again.' 
    }, { status: 500 })
  }
}
