import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { clerkIdToUuid } from '@/lib/user-management'
import { RedisCache, RedisRateLimit, RedisSession } from '@/lib/redis'
import Groq from 'groq-sdk'

// Check if Groq API key is configured
const groqApiKey = process.env.GROQ_API_KEY
const groq = groqApiKey && groqApiKey !== 'your_groq_api_key_here' 
  ? new Groq({ apiKey: groqApiKey })
  : null

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export async function POST(request: NextRequest) {
  try {
    console.log('💬 Chat API route called at:', new Date().toISOString())
    
    const { userId } = await auth()
    
    if (!userId) {
      console.log('❌ Unauthorized request - no user ID')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limiting for chat
    const rateLimitResult = await RedisRateLimit.checkLimit(
      `chat:${userId}`, 
      30, // 30 messages
      300 // per 5 minutes
    )

    if (!rateLimitResult.allowed) {
      return NextResponse.json({ 
        error: 'Rate limit exceeded. Please slow down.',
        resetTime: rateLimitResult.resetTime,
        remaining: rateLimitResult.remaining
      }, { status: 429 })
    }

    const dbUserId = clerkIdToUuid(userId)
    const { message, documentId, chatHistory } = await request.json()

    console.log('📨 Request received:', { userId: dbUserId, documentId, messageLength: message?.length })

    if (!message || !documentId) {
      return NextResponse.json(
        { error: 'Missing required fields: message and documentId' },
        { status: 400 }
      )
    }

    // Check cached chat history first
    let cachedHistory = await RedisCache.get(`chat_history:${documentId}:${userId}`)
    const finalChatHistory = cachedHistory || chatHistory || []

    // Check cached document context
    let documentContext = await RedisCache.get(`doc_context:${documentId}`)

    // Get document info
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
        return NextResponse.json(
          { error: 'Document not found' },
          { status: 404 }
        )
      }
      
      console.log('✅ Found document with raw Clerk ID, will use it')
      document = docFallback
    }

    // Get relevant document chunks for context if not cached
    if (!documentContext) {
      const { data: chunks } = await supabaseAdmin
        .from('document_chunks')
        .select('content, metadata')
        .eq('document_id', documentId)
        .limit(10)

      if (chunks && chunks.length > 0) {
        documentContext = chunks.map(chunk => chunk.content).join('\n\n')
      } else {
        documentContext = `Document: ${document.file_name}\nUpload Date: ${document.upload_date}`
      }
      
      // Cache the document context for 2 hours
      await RedisCache.set(`doc_context:${documentId}`, documentContext, 7200)
    } else {
      console.log('📋 Using cached document context')
    }

    let responseMessage = ''

    if (groq) {
      try {
        console.log('🤖 Using Groq API for chat response')
        
        const systemMessage = {
          role: 'system' as const,
          content: `You are an AI assistant helping users understand and analyze their PDF documents. 

Current document context:
---
${documentContext}
---

Instructions:
- Answer questions about the document content based on the context provided
- If the user asks something not covered in the context, politely explain that you need more specific information about that topic from the document
- Be helpful, accurate, and concise
- If asked about document structure, pages, or metadata, use the available information
- For summaries, focus on the key points and main themes from the content`
        }

        const messages = [
          systemMessage,
          ...(finalChatHistory || []).slice(-10), // Keep last 10 messages for context
          {
            role: 'user' as const,
            content: message
          }
        ]

        const completion = await groq.chat.completions.create({
          model: 'llama-3.1-8b-instant',
          messages,
          max_tokens: 1000,
          temperature: 0.7,
        })

        responseMessage = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.'
        console.log('✅ Groq response received')
        
      } catch (groqError) {
        console.error('Groq API error:', groqError)
        responseMessage = 'I apologize, but I\'m having trouble accessing the AI service right now. Please try again in a moment.'
      }
    } else {
      console.log('⚠️ Groq API not available, using fallback response')
      responseMessage = `I can see you're asking about "${message}" regarding your document "${document.file_name}". 

While I'm currently unable to provide AI-powered analysis (API configuration needed), I can tell you that your document was uploaded on ${new Date(document.upload_date).toLocaleDateString()} and appears to be processed successfully.

To get AI-powered responses, please ensure the Groq API key is properly configured in your environment variables.`
    }

    // Store chat interaction and update cache
    try {
      await supabaseAdmin
        .from('chat_messages')
        .insert([
          {
            document_id: documentId,
            user_id: dbUserId,
            message: message,
            response: responseMessage,
            timestamp: new Date().toISOString()
          }
        ])
      console.log('💾 Chat message stored')

      // Update chat history cache
      const updatedHistory = [
        ...(finalChatHistory || []),
        {
          role: 'user' as const,
          content: message,
          timestamp: new Date().toISOString()
        },
        {
          role: 'assistant' as const,
          content: responseMessage,
          timestamp: new Date().toISOString()
        }
      ].slice(-20) // Keep last 20 messages

      await RedisCache.set(`chat_history:${documentId}:${userId}`, updatedHistory, 3600) // 1 hour
      
      // Also cache document context for faster subsequent requests
      await RedisCache.set(`doc_context:${documentId}`, documentContext, 7200) // 2 hours
    } catch (storageError) {
      console.error('Failed to store chat message:', storageError)
    }

    return NextResponse.json({
      message: responseMessage,
      timestamp: new Date().toISOString(),
      success: true
    })
    
  } catch (error) {
    console.error('❌ Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error', message: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
