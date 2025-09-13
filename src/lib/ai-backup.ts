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

const qaPrompt = PromptTemplate.fromTemplate(`
You are a helpful AI assistant that answers questions based on PDF document content.

Context from the document:
{context}

Question: {question}

Please provide a clear, accurate answer based on the document content. If the answer cannot be found in the provided context, please say so.

Answer:
`)

const extractPrompt = PromptTemplate.fromTemplate(`
You are a data extraction specialist. Extract structured information from the following PDF content.

Content:
{content}

Extraction Type: {extractionType}

Please extract the requested information in a clear, structured format. If the requested data type is not found, indicate this clearly.

Extracted Data:
`)

export async function summarizeDocument(content: string): Promise<string> {
  const chain = summarizePrompt.pipe(llm).pipe(new StringOutputParser())
  return await chain.invoke({ content })
}

export async function answerQuestion(
  question: string,
  documentId?: string
): Promise<string> {
  // Get relevant context from vector database
  const similarDocs = await searchSimilarDocuments(question, documentId, 5)
  
  const context = similarDocs
    .map(doc => doc.metadata?.text || '')
    .join('\n\n')

  if (!context.trim()) {
    return "I couldn't find relevant information in the document to answer your question."
  }

  const chain = qaPrompt.pipe(llm).pipe(new StringOutputParser())
  return await chain.invoke({ context, question })
}

export async function extractData(
  content: string,
  extractionType: string
): Promise<string> {
  const chain = extractPrompt.pipe(llm).pipe(new StringOutputParser())
  return await chain.invoke({ content, extractionType })
}

export async function translateContent(
  content: string,
  targetLanguage: string
): Promise<string> {
  const translatePrompt = PromptTemplate.fromTemplate(`
Translate the following text to {targetLanguage}. Maintain the original formatting and structure as much as possible.

Text to translate:
{content}

Translation:
`)

  const chain = translatePrompt.pipe(llm).pipe(new StringOutputParser())
  return await chain.invoke({ content, targetLanguage })
}

// Batch processing for multiple documents
export async function batchSummarizeDocuments(contents: string[]): Promise<string[]> {
  const summaries = await Promise.all(
    contents.map(content => summarizeDocument(content))
  )
  return summaries
}

export async function semanticSearch(
  query: string,
  documentIds?: string[]
): Promise<Array<{ documentId: string; content: string; score: number }>> {
  const results = await searchSimilarDocuments(query, undefined, 10)
  
  return results
    .filter(result => {
      if (!documentIds) return true
      const docId = result.metadata?.documentId
      return docId && typeof docId === 'string' && documentIds.includes(docId)
    })
    .map(result => ({
      documentId: String(result.metadata?.documentId || ''),
      content: String(result.metadata?.text || ''),
      score: result.score || 0,
    }))
}
