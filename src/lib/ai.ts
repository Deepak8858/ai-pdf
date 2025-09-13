import Groq from 'groq-sdk'

// Initialize Groq client with error checking
const groqApiKey = process.env.GROQ_API_KEY

console.log('🔑 AI Library Groq API Key:', groqApiKey ? `${groqApiKey.substring(0, 10)}...` : 'NOT FOUND')

const groq = groqApiKey && groqApiKey !== 'your_groq_api_key_here' 
  ? new Groq({ apiKey: groqApiKey })
  : null

export async function summarizeDocument(content: string): Promise<string> {
  try {
    // Check if Groq is configured
    if (!groq) {
      console.warn('⚠️ Groq API not configured, using fallback summary')
      return `Document Summary (Fallback):

This document appears to contain ${content.length} characters of content. 

Key observations:
- Document has been successfully uploaded and processed
- Content is available for analysis
- AI summarization requires API key configuration

Please configure your GROQ_API_KEY environment variable to enable AI-powered summaries.`
    }

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: 'You are an expert document analyst. Provide comprehensive summaries of PDF content.'
        },
        {
          role: 'user',
          content: `Please provide a comprehensive summary of the following PDF content:

Content:
${content}

Please provide:
1. A brief overview (2-3 sentences)
2. Key points and main topics
3. Important details or data
4. Actionable insights if applicable

Summary:`
        }
      ],
      max_tokens: 1000,
      temperature: 0.1,
    })

    return completion.choices[0]?.message?.content || 'Unable to generate summary'
  } catch (error) {
    console.error('Error summarizing document:', error)
    throw new Error('Failed to summarize document')
  }
}

export async function answerQuestion(question: string, context: string, documentId?: string): Promise<string> {
  try {
    // Check if Groq is configured
    if (!groq) {
      console.warn('⚠️ Groq API not configured, using fallback response')
      return `I understand you're asking: "${question}"

Unfortunately, AI-powered question answering is currently unavailable because the GROQ_API_KEY is not configured.

Based on the document context available, I can see that the document contains relevant information, but I cannot provide an AI-generated analysis without the API key.

Please configure your GROQ_API_KEY environment variable to enable AI-powered question answering.`
    }

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful AI assistant that answers questions based on PDF document content. Provide accurate and helpful answers based on the provided context.'
        },
        {
          role: 'user',
          content: `Context from the document:
${context}

Question: ${question}

Please provide a clear and accurate answer based on the document content:`
        }
      ],
      max_tokens: 500,
      temperature: 0.1,
    })

    return completion.choices[0]?.message?.content || 'Unable to answer question'
  } catch (error) {
    console.error('Error answering question:', error)
    throw new Error('Failed to answer question')
  }
}

export async function extractData(content: string, extractionType: string): Promise<string> {
  try {
    // Check if Groq is configured
    if (!groq) {
      console.warn('⚠️ Groq API not configured, using fallback data extraction')
      return `Data Extraction Request: ${extractionType}

Unfortunately, AI-powered data extraction is currently unavailable because the GROQ_API_KEY is not configured.

The document contains ${content.length} characters of content that could be analyzed for ${extractionType}.

Please configure your GROQ_API_KEY environment variable to enable AI-powered data extraction.`
    }

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: `You are an expert data extraction specialist. Extract specific information from PDF documents.`
        },
        {
          role: 'user',
          content: `Please extract ${extractionType} from the following PDF content:

Content:
${content}

Extract only the relevant ${extractionType} and present them in a clear, structured format:`
        }
      ],
      max_tokens: 800,
      temperature: 0.1,
    })

    return completion.choices[0]?.message?.content || 'Unable to extract data'
  } catch (error) {
    console.error('Error extracting data:', error)
    throw new Error('Failed to extract data')
  }
}

export async function translateContent(content: string, targetLanguage: string): Promise<string> {
  try {
    // Check if Groq is configured
    if (!groq) {
      console.warn('⚠️ Groq API not configured, using fallback translation')
      return `Translation Request: ${targetLanguage}

Unfortunately, AI-powered translation is currently unavailable because the GROQ_API_KEY is not configured.

The document contains content that could be translated to ${targetLanguage}.

Please configure your GROQ_API_KEY environment variable to enable AI-powered translation.`
    }

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: 'You are a professional translator. Translate PDF content accurately while maintaining the original meaning and structure.'
        },
        {
          role: 'user',
          content: `Please translate the following PDF content to ${targetLanguage}:

Content:
${content}

Translation:`
        }
      ],
      max_tokens: 1500,
      temperature: 0.1,
    })

    return completion.choices[0]?.message?.content || 'Unable to translate content'
  } catch (error) {
    console.error('Error translating content:', error)
    throw new Error('Failed to translate content')
  }
}

export async function searchDocuments(query: string): Promise<any[]> {
  try {
    // Simple fallback without vector search
    console.log('Document search requested for:', query)
    return []
  } catch (error) {
    console.error('Error searching documents:', error)
    return []
  }
}
