import { Queue, Worker, Job } from 'bullmq'
import { redisConnection, RedisCache, isRedisConnected } from '@/lib/redis'
import { extractTextFromPDF, processPDFWithOCR } from '../lib/pdf-processing'
import { storeDocumentEmbedding } from '../lib/pinecone'
import { getFileFromS3 } from '../lib/storage'
import { supabaseAdmin } from '../lib/supabase'

// Enhanced Job queues with Redis integration
export const pdfProcessingQueue = new Queue('pdf-processing', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 20,
    removeOnFail: 10,
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    delay: 0,
  },
})

export const embeddingQueue = new Queue('embedding-generation', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 20,
    removeOnFail: 10,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    delay: 1000, // Small delay to allow PDF processing to complete
  },
})

export const ocrQueue = new Queue('ocr-processing', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 15,
    removeOnFail: 8,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 3000,
    },
    delay: 500,
  },
})

export const analysisQueue = new Queue('document-analysis', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 15,
    removeOnFail: 8,
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    delay: 2000, // Wait for embeddings to be ready
  },
})

// Job interfaces
export interface PDFProcessingJob {
  documentId: string
  fileKey: string
  userId: string
}

export interface EmbeddingJob {
  documentId: string
  pageNumber: number
  text: string
  metadata?: Record<string, any>
}

export interface OCRJob {
  documentId: string
  imageBuffer: Buffer
  pageNumber: number
}

export interface AnalysisJob {
  documentId: string
  userId: string
  analysisType: 'summary' | 'keywords' | 'sentiment' | 'full'
}

// Workers
let pdfWorker: Worker | null = null
let embeddingWorker: Worker | null = null
let ocrWorker: Worker | null = null
let analysisWorker: Worker | null = null

// Initialize workers
export async function initializeWorkers() {
  if (!isRedisConnected()) {
    console.warn('Redis not connected, workers will not be initialized')
    return false
  }

  try {
    // PDF Processing Worker
    pdfWorker = new Worker(
      'pdf-processing',
      async (job: Job<PDFProcessingJob>) => {
        const { documentId, fileKey, userId } = job.data
        
        try {
          // Cache job progress
          await RedisCache.set(`job:pdf:${documentId}`, { 
            status: 'processing', 
            progress: 0,
            startTime: Date.now()
          }, 3600)

          // Update status to processing
          await supabaseAdmin
            .from('documents')
            .update({ upload_status: 'PROCESSING' })
            .eq('id', documentId)

          // Get file from S3
          const downloadResult = await getFileFromS3(fileKey)
          
          if (!downloadResult.success || !downloadResult.data) {
            throw new Error(`Failed to download file: ${downloadResult.error}`)
          }
          
          // Extract text from PDF
          const result = await extractTextFromPDF(downloadResult.data)
          
          // Update progress
          await RedisCache.set(`job:pdf:${documentId}`, { 
            status: 'processing', 
            progress: 60,
            stage: 'generating_embeddings'
          }, 3600)
          
          // Store text content and generate embeddings for each page
          for (const page of result.pages) {
            if (embeddingQueue) {
              await embeddingQueue.add('generate-embedding', {
                documentId,
                pageNumber: page.pageNumber,
                text: page.text,
                metadata: {
                  fileKey,
                  userId,
                  pageCount: result.metadata.pageCount,
                }
              })
            }
          }

          // Store document metadata
          await supabaseAdmin
            .from('documents')
            .update({
              upload_status: 'SUCCESS',
              page_count: result.metadata.pageCount,
              processed_at: new Date().toISOString(),
            })
            .eq('id', documentId)

          // Update progress to complete
          await RedisCache.set(`job:pdf:${documentId}`, { 
            status: 'completed', 
            progress: 100,
            stage: 'complete',
            completedAt: Date.now()
          }, 3600)

          return { 
            success: true, 
            documentId, 
            pageCount: result.metadata.pageCount 
          }

        } catch (error) {
          console.error('PDF processing failed:', error)
          
          // Update status to failed
          await supabaseAdmin
            .from('documents')
            .update({ upload_status: 'FAILED' })
            .eq('id', documentId)

          // Cache failure
          await RedisCache.set(`job:pdf:${documentId}`, { 
            status: 'failed', 
            progress: 0,
            error: error instanceof Error ? error.message : 'Unknown error',
            failedAt: Date.now()
          }, 3600)

          throw error
        }
      },
      { connection: redisConnection }
    )

    // Embedding Generation Worker
    embeddingWorker = new Worker(
      'embedding-generation',
      async (job: Job<EmbeddingJob>) => {
        const { documentId, pageNumber, text, metadata } = job.data
        
        try {
          // Check cache first
          const cacheKey = `embedding:${documentId}:${pageNumber}`
          const cached = await RedisCache.get(cacheKey)
          
          if (cached) {
            console.log(`Using cached embedding for document ${documentId} page ${pageNumber}`)
            return cached
          }

          // Generate and store embedding
          const result = await storeDocumentEmbedding(documentId, pageNumber, text, metadata)
          
          // Cache the result
          await RedisCache.set(cacheKey, result, 86400) // 24 hours
          
          return result
          
        } catch (error) {
          console.error('Embedding generation failed:', error)
          throw error
        }
      },
      { connection: redisConnection }
    )

    // OCR Processing Worker
    ocrWorker = new Worker(
      'ocr-processing',
      async (job: Job<OCRJob>) => {
        const { documentId, imageBuffer, pageNumber } = job.data
        
        try {
          const cacheKey = `ocr:${documentId}:${pageNumber}`
          
          // Check cache first
          const cached = await RedisCache.get(cacheKey)
          if (cached) {
            console.log(`Using cached OCR result for document ${documentId} page ${pageNumber}`)
            return cached
          }

          // Process OCR
          const text = await processPDFWithOCR(imageBuffer)
          
          const result = {
            documentId,
            pageNumber,
            text: typeof text === 'string' ? text : '[OCR processing placeholder]',
            extractedAt: new Date().toISOString()
          }
          
          // Cache the result
          await RedisCache.set(cacheKey, result, 86400) // 24 hours
          
          // Generate embedding for OCR text if significant content found
          if (result.text.trim() && result.text !== '[OCR processing placeholder]' && embeddingQueue) {
            await embeddingQueue.add('generate-embedding', {
              documentId,
              pageNumber,
              text: result.text,
              metadata: {
                source: 'ocr',
                processedAt: new Date().toISOString()
              }
            })
          }
          
          return result
          
        } catch (error) {
          console.error('OCR processing failed:', error)
          throw error
        }
      },
      { connection: redisConnection }
    )

    // Document Analysis Worker
    analysisWorker = new Worker(
      'document-analysis',
      async (job: Job<AnalysisJob>) => {
        const { documentId, userId, analysisType } = job.data
        
        try {
          const cacheKey = `analysis:${documentId}:${analysisType}`
          
          // Check cache first
          const cached = await RedisCache.get(cacheKey)
          if (cached) {
            console.log(`Using cached analysis for document ${documentId} type ${analysisType}`)
            return cached
          }

          // Fetch document content from database
          const { data: document } = await supabaseAdmin
            .from('documents')
            .select('*')
            .eq('id', documentId)
            .single()

          if (!document) {
            throw new Error('Document not found')
          }

          // Placeholder analysis logic
          let analysisResult: any = {}
          
          switch (analysisType) {
            case 'summary':
              analysisResult = {
                summary: 'Document summary will be generated here using AI',
                keyPoints: ['Point 1', 'Point 2', 'Point 3'],
                wordCount: 1500,
              }
              break
              
            case 'keywords':
              analysisResult = {
                keywords: ['keyword1', 'keyword2', 'keyword3'],
                tags: ['tag1', 'tag2'],
                categories: ['business', 'legal']
              }
              break
              
            case 'sentiment':
              analysisResult = {
                overall: 'neutral',
                confidence: 0.75,
                breakdown: {
                  positive: 0.3,
                  neutral: 0.5,
                  negative: 0.2
                }
              }
              break
              
            case 'full':
              analysisResult = {
                summary: 'Full analysis summary',
                keywords: ['keyword1', 'keyword2'],
                sentiment: 'neutral',
                metadata: {
                  processingTime: Date.now(),
                  version: '1.0'
                }
              }
              break
          }

          const result = {
            documentId,
            analysisType,
            result: analysisResult,
            processedAt: new Date().toISOString(),
            userId
          }
          
          // Cache the result for 1 hour
          await RedisCache.set(cacheKey, result, 3600)
          
          return result
          
        } catch (error) {
          console.error('Document analysis failed:', error)
          throw error
        }
      },
      { connection: redisConnection }
    )

    console.log('✅ All PDF processing workers initialized successfully')
    return true
    
  } catch (error) {
    console.error('❌ Failed to initialize workers:', error)
    return false
  }
}

// Queue management functions
export async function addPDFProcessingJob(documentId: string, fileKey: string, userId: string) {
  if (!pdfProcessingQueue) {
    throw new Error('PDF processing queue not available')
  }
  
  return await pdfProcessingQueue.add('process-pdf', {
    documentId,
    fileKey,
    userId
  }, {
    jobId: `pdf-${documentId}`, // Prevent duplicate jobs
    removeOnComplete: 20,
    removeOnFail: 10,
  })
}

export async function addEmbeddingJob(documentId: string, pageNumber: number, text: string, metadata?: Record<string, any>) {
  if (!embeddingQueue) {
    throw new Error('Embedding queue not available')
  }
  
  return await embeddingQueue.add('generate-embedding', {
    documentId,
    pageNumber,
    text,
    metadata
  })
}

export async function addOCRJob(documentId: string, imageBuffer: Buffer, pageNumber: number) {
  if (!ocrQueue) {
    throw new Error('OCR queue not available')
  }
  
  return await ocrQueue.add('process-ocr', {
    documentId,
    imageBuffer,
    pageNumber
  })
}

export async function addAnalysisJob(documentId: string, userId: string, analysisType: 'summary' | 'keywords' | 'sentiment' | 'full') {
  if (!analysisQueue) {
    throw new Error('Analysis queue not available')
  }
  
  return await analysisQueue.add('analyze-document', {
    documentId,
    userId,
    analysisType
  }, {
    jobId: `analysis-${documentId}-${analysisType}`, // Prevent duplicate analysis jobs
  })
}

// Queue monitoring and management
export async function getQueueStats() {
  if (!isRedisConnected()) {
    return null
  }

  const stats: Record<string, any> = {}
  
  const queues = [
    { name: 'pdf-processing', queue: pdfProcessingQueue },
    { name: 'embedding-generation', queue: embeddingQueue },
    { name: 'ocr-processing', queue: ocrQueue },
    { name: 'document-analysis', queue: analysisQueue }
  ]

  for (const { name, queue } of queues) {
    if (queue) {
      const waiting = await queue.getWaiting()
      const active = await queue.getActive()
      const completed = await queue.getCompleted()
      const failed = await queue.getFailed()
      
      stats[name] = {
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length
      }
    }
  }
  
  return stats
}

export async function getJobProgress(documentId: string, jobType: 'pdf' | 'embedding' | 'ocr' | 'analysis' = 'pdf') {
  const progressKey = `job:${jobType}:${documentId}`
  return await RedisCache.get(progressKey)
}

export async function cleanupQueues() {
  const cleanupTasks = []
  
  if (pdfProcessingQueue) {
    cleanupTasks.push(pdfProcessingQueue.clean(24 * 60 * 60 * 1000, 100, 'completed'))
    cleanupTasks.push(pdfProcessingQueue.clean(24 * 60 * 60 * 1000, 50, 'failed'))
  }
  
  if (embeddingQueue) {
    cleanupTasks.push(embeddingQueue.clean(24 * 60 * 60 * 1000, 100, 'completed'))
    cleanupTasks.push(embeddingQueue.clean(24 * 60 * 60 * 1000, 50, 'failed'))
  }
  
  if (ocrQueue) {
    cleanupTasks.push(ocrQueue.clean(24 * 60 * 60 * 1000, 100, 'completed'))
    cleanupTasks.push(ocrQueue.clean(24 * 60 * 60 * 1000, 50, 'failed'))
  }
  
  if (analysisQueue) {
    cleanupTasks.push(analysisQueue.clean(24 * 60 * 60 * 1000, 100, 'completed'))
    cleanupTasks.push(analysisQueue.clean(24 * 60 * 60 * 1000, 50, 'failed'))
  }
  
  await Promise.all(cleanupTasks)
}

// Enhanced graceful shutdown
export async function shutdown() {
  console.log('🔄 Shutting down PDF processing workers...')
  
  const shutdownTasks = []
  
  if (pdfWorker) {
    shutdownTasks.push(pdfWorker.close())
  }
  
  if (embeddingWorker) {
    shutdownTasks.push(embeddingWorker.close())
  }
  
  if (ocrWorker) {
    shutdownTasks.push(ocrWorker.close())
  }
  
  if (analysisWorker) {
    shutdownTasks.push(analysisWorker.close())
  }
  
  await Promise.all(shutdownTasks)
  console.log('✅ All workers shut down successfully')
}

// Initialize workers on module load
initializeWorkers().catch(console.error)

// Graceful shutdown handling
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
