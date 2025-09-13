import { Pinecone } from '@pinecone-database/pinecone'

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
})

export const pineconeIndex = pinecone.index(process.env.PINECONE_INDEX_NAME!)

// Simple text embedding using character-based hashing (fallback for development)
function simpleTextEmbedding(text: string): number[] {
  // Normalize text
  const normalizedText = text.toLowerCase().replace(/[^\w\s]/g, ' ').trim()
  
  // Create a simple 1024-dimension embedding (matching your Pinecone index)
  const embedding = new Array(1024).fill(0)
  
  // Use character codes and position to create features
  for (let i = 0; i < normalizedText.length && i < 1024; i++) {
    const charCode = normalizedText.charCodeAt(i)
    embedding[i % 1024] += charCode / 256.0 // Normalize to 0-1 range
  }
  
  // Add word-level features
  const words = normalizedText.split(/\s+/).filter(w => w.length > 0)
  words.forEach((word, wordIndex) => {
    const wordHash = word.split('').reduce((hash, char) => {
      return ((hash << 5) - hash + char.charCodeAt(0)) & 0x7fffffff
    }, 0)
    embedding[wordHash % 1024] += 0.1
  })
  
  // Normalize the vector
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
  if (magnitude > 0) {
    for (let i = 0; i < embedding.length; i++) {
      embedding[i] /= magnitude
    }
  }
  
  return embedding
}

export async function createEmbedding(text: string): Promise<number[]> {
  // Check if we have OpenAI API key
  if (!process.env.OPENAI_API_KEY) {
    console.log('OpenAI API key not found, using simple embedding fallback')
    return simpleTextEmbedding(text)
  }

  try {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-ada-002',
        input: text,
      }),
    })

    const data = await response.json()
    
    // Debug logging
    console.log('Embedding API response status:', response.status)
    
    if (!response.ok) {
      console.log('OpenAI API error, falling back to simple embedding:', data)
      return simpleTextEmbedding(text)
    }
    
    if (!data.data || !data.data[0] || !data.data[0].embedding) {
      console.log('Invalid embedding response, falling back to simple embedding:', data)
      return simpleTextEmbedding(text)
    }
    
    // OpenAI embeddings are 1536 dimensions, but your Pinecone index is 1024
    // Truncate to match your index dimensions
    const fullEmbedding = data.data[0].embedding
    return fullEmbedding.slice(0, 1024)
  } catch (error) {
    console.log('Error calling OpenAI API, falling back to simple embedding:', error)
    return simpleTextEmbedding(text)
  }
}

export async function storeDocumentEmbedding(
  documentId: string,
  pageNumber: number,
  text: string,
  metadata?: Record<string, any>
) {
  const embedding = await createEmbedding(text)
  
  await pineconeIndex.upsert([
    {
      id: `${documentId}-${pageNumber}`,
      values: embedding,
      metadata: {
        documentId,
        pageNumber,
        text: text.substring(0, 1000), // Truncate for metadata
        ...metadata,
      },
    },
  ])
}

export async function searchSimilarDocuments(
  query: string,
  documentId?: string,
  topK: number = 5
) {
  const queryEmbedding = await createEmbedding(query)
  
  const searchParams: any = {
    vector: queryEmbedding,
    topK,
    includeMetadata: true,
    includeValues: false,
  }

  if (documentId) {
    searchParams.filter = { documentId }
  }

  const results = await pineconeIndex.query(searchParams)
  return results.matches || []
}
