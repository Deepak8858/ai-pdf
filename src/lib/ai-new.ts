import Groq from 'groq-sdk'

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
})

export async function summarizeDocument(content: string): Promise<string> {
  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-70b-versatile',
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
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-70b-versatile',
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
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-70b-versatile',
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
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-70b-versatile',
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
