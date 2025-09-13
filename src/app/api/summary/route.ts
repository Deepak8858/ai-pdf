import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { clerkIdToUuid } from '@/lib/user-management'
import { RedisCache, RedisRateLimit } from '@/lib/redis'
import Groq from 'groq-sdk'

// Check if Groq API key is configured
const groqApiKey = process.env.GROQ_API_KEY

const groq = groqApiKey && groqApiKey !== 'your_groq_api_key_here' 
  ? new Groq({ apiKey: groqApiKey })
  : null

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limiting
    const rateLimitResult = await RedisRateLimit.checkLimit(
      `summary:${userId}`, 
      10, // 10 requests
      300 // per 5 minutes
    )

    if (!rateLimitResult.allowed) {
      return NextResponse.json({ 
        error: 'Rate limit exceeded. Please try again later.',
        resetTime: rateLimitResult.resetTime
      }, { status: 429 })
    }

    const dbUserId = clerkIdToUuid(userId)
    const { documentId, summaryType = 'overview' } = await request.json()

    if (!documentId) {
      return NextResponse.json({ error: 'Document ID required' }, { status: 400 })
    }

    // Check cache first
    const cacheKey = `summary:${documentId}:${summaryType}`
    const cachedSummary = await RedisCache.get(cacheKey)
    
    if (cachedSummary) {
      console.log('📋 Using cached summary for document:', documentId)
      return NextResponse.json({
        summary: cachedSummary,
        cached: true,
        timestamp: new Date().toISOString()
      })
    }

    // Check if Groq is configured
    if (!groq) {
      return NextResponse.json({ 
        error: 'Groq API is not configured. Please add GROQ_API_KEY to your environment variables.' 
      }, { status: 500 })
    }

    console.log('📄 Summary request:', { userId: dbUserId, documentId, summaryType })

    // Get document and its processed content
    let { data: document, error: docError } = await supabaseAdmin
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', dbUserId)
      .single()

    if (docError || !document) {
      console.error('Document not found with UUID user_id. Trying with raw Clerk ID...:', docError)
      // Fallback: try with raw Clerk ID for backwards compatibility
      const { data: docFallback, error: fallbackError } = await supabaseAdmin
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .eq('user_id', userId)
        .single()
      
      if (fallbackError || !docFallback) {
        console.error('Document not found with either UUID or Clerk ID:', fallbackError)
        return NextResponse.json({ error: 'Document not found' }, { status: 404 })
      }
      
      console.log('✅ Found document with raw Clerk ID, will use it')
      document = docFallback
    }

    // Get document chunks for content
    const { data: chunks, error: chunksError } = await supabaseAdmin
      .from('document_chunks')
      .select('content, metadata')
      .eq('document_id', documentId)
      .order('chunk_index', { ascending: true })

    if (chunksError) {
      console.error('Error fetching chunks:', chunksError)
      return NextResponse.json({ error: 'Failed to fetch document content' }, { status: 500 })
    }

    if (!chunks || chunks.length === 0) {
      return NextResponse.json({ error: 'No processed content found for document' }, { status: 404 })
    }

    // Combine all chunks into full text
    const fullText = chunks.map(chunk => chunk.content).join('\n\n')

    // Prepare summary prompt based on type
    const summaryPrompts = {
      overview: 'Provide a comprehensive overview of this document, highlighting the main topics, key points, and overall structure.',
      keypoints: 'Extract and list the key points, main arguments, and important facts from this document.',
      executive: 'Create an executive summary focusing on the most critical information, decisions, and actionable insights.',
      detailed: 'Provide a detailed summary that covers all major sections, important details, and supporting information.',
      bullets: 'Summarize this document in clear bullet points, organizing information by topics or sections.'
    }

    const prompt = summaryPrompts[summaryType as keyof typeof summaryPrompts] || summaryPrompts.overview

    // Call Groq API for summary
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: `You are an AI assistant specialized in document analysis and summarization. 
          Create clear, well-structured summaries that capture the essence of the content.
          
          Document Information:
          - File: ${document.file_name}
          - Upload Date: ${new Date(document.upload_date).toLocaleDateString()}
          - Processing Status: ${document.processing_status}
          `
        },
        {
          role: 'user',
          content: `${prompt}

Document Content:
---
${fullText}
---

Please provide a ${summaryType} summary of this content.`
        }
      ],
      max_tokens: 1000,
      temperature: 0.3, // Lower temperature for more consistent summaries
    })

    const summary = completion.choices[0]?.message?.content

    if (!summary) {
      throw new Error('No summary generated')
    }

    // Store summary in database (don't depend on user_id column to avoid UUID cast issues)
    const { error: summaryError } = await supabaseAdmin
      .from('document_summaries')
      .upsert({
        document_id: documentId,
        summary_type: summaryType,
        summary_content: summary,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'document_id,summary_type'
      })

    if (summaryError) {
      console.warn('Failed to store summary:', summaryError)
      // Don't fail the request if storage fails
    }

    // Cache the summary for 1 hour
    await RedisCache.set(cacheKey, summary, 3600)

    console.log('✅ Summary generated, stored, and cached')

    return NextResponse.json({
      summary,
      summaryType,
      documentName: document.file_name,
      generatedAt: new Date().toISOString(),
      cached: false
    })

  } catch (error) {
    console.error('❌ Summary error:', error)
    return NextResponse.json(
      { error: 'Failed to generate summary' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const dbUserId = clerkIdToUuid(userId)
    const { searchParams } = new URL(request.url)
    const documentId = searchParams.get('documentId')

    if (!documentId) {
      return NextResponse.json({ error: 'Document ID required' }, { status: 400 })
    }

    // Check cache first
    const cacheKey = `summaries:${documentId}`
    const cachedSummaries = await RedisCache.get(cacheKey)
    
    if (cachedSummaries) {
      console.log('📋 Using cached summaries for document:', documentId)
      return NextResponse.json({
        summaries: cachedSummaries,
        cached: true
      })
    }

    // Verify the document belongs to the user first (authorization)
    let { data: doc, error: docErr } = await supabaseAdmin
      .from('documents')
      .select('id, user_id')
      .eq('id', documentId)
      .eq('user_id', dbUserId)
      .single()

    if (docErr || !doc) {
      console.error('Document not found with UUID user_id. Trying with raw Clerk ID...:', docErr)
      // Fallback: try with raw Clerk ID for backwards compatibility
      const { data: docFallback, error: fallbackError } = await supabaseAdmin
        .from('documents')
        .select('id, user_id')
        .eq('id', documentId)
        .eq('user_id', userId)
        .single()
      
      if (fallbackError || !docFallback) {
        console.error('Document not found with either UUID or Clerk ID:', fallbackError)
        return NextResponse.json({ error: 'Document not found' }, { status: 404 })
      }
      
      console.log('✅ Found document with raw Clerk ID, will use it')
      doc = docFallback
    }

    // Get existing summaries for the document (no user_id filter to avoid UUID issues)
    const { data: summaries, error } = await supabaseAdmin
      .from('document_summaries')
      .select('*')
      .eq('document_id', documentId)
      .order('created_at', { ascending: false })

    if (error) {
      throw error
    }

    // Cache the summaries for 30 minutes
    await RedisCache.set(cacheKey, summaries, 1800)

    return NextResponse.json({ 
      summaries,
      cached: false
    })

  } catch (error) {
    console.error('❌ Get summaries error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch summaries' },
      { status: 500 }
    )
  }
}
