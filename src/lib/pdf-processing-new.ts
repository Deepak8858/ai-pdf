import { createWorker } from 'tesseract.js'
import pdfParse from 'pdf-parse'

export interface PDFPage {
  pageNumber: number
  text: string
  images?: string[]
}

export interface PDFProcessingResult {
  pages: PDFPage[]
  metadata: {
    title?: string
    author?: string
    subject?: string
    creator?: string
    producer?: string
    creationDate?: Date
    modDate?: Date
    pageCount: number
  }
}

/**
 * Extract text from PDF using pdf-parse (more reliable for server-side processing)
 */
export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<PDFProcessingResult> {
  try {
    console.log('Processing PDF with pdf-parse...')
    
    // Use pdf-parse to extract text and metadata
    const data = await pdfParse(pdfBuffer)
    
    console.log(`PDF processed: ${data.numpages} pages, ${data.text.length} characters`)
    
    // Split text by pages (approximate - pdf-parse doesn't provide per-page text)
    const textPerPage = Math.ceil(data.text.length / data.numpages)
    const pages: PDFPage[] = []
    
    for (let i = 0; i < data.numpages; i++) {
      const start = i * textPerPage
      const end = Math.min((i + 1) * textPerPage, data.text.length)
      const pageText = data.text.substring(start, end)
      
      pages.push({
        pageNumber: i + 1,
        text: pageText.trim()
      })
    }
    
    // If no pages were created but we have text, put it all in one page
    if (pages.length === 0 && data.text.trim()) {
      pages.push({
        pageNumber: 1,
        text: data.text.trim()
      })
    }

    return {
      pages,
      metadata: {
        title: data.info?.Title || undefined,
        author: data.info?.Author || undefined,
        subject: data.info?.Subject || undefined,
        creator: data.info?.Creator || undefined,
        producer: data.info?.Producer || undefined,
        creationDate: data.info?.CreationDate ? new Date(data.info.CreationDate) : undefined,
        modDate: data.info?.ModDate ? new Date(data.info.ModDate) : undefined,
        pageCount: data.numpages || pages.length
      }
    }
  } catch (error) {
    console.error('Error extracting text from PDF:', error)
    throw new Error('Failed to extract text from PDF')
  }
}

/**
 * Perform OCR on image buffer using Tesseract.js
 */
export async function performOCR(imageBuffer: Buffer): Promise<string> {
  try {
    const worker = await createWorker('eng')
    const { data: { text } } = await worker.recognize(imageBuffer)
    await worker.terminate()
    return text.trim()
  } catch (error) {
    console.error('Error performing OCR:', error)
    throw new Error('Failed to perform OCR on image')
  }
}

/**
 * Extract images from PDF (placeholder - pdf-parse doesn't extract images)
 */
export async function extractImagesFromPDF(buffer: Buffer): Promise<string[]> {
  try {
    console.log('Image extraction not implemented with pdf-parse')
    return []
  } catch (error) {
    console.error('Error extracting images from PDF:', error)
    return []
  }
}

/**
 * Enhanced PDF processing with text extraction and optional OCR
 */
export async function processPDFWithOCR(buffer: Buffer): Promise<PDFProcessingResult> {
  try {
    console.log('Starting comprehensive PDF processing...')
    
    // First, try to extract text normally
    const result = await extractTextFromPDF(buffer)
    
    // Check if we got meaningful text
    const totalTextLength = result.pages.reduce((sum, page) => sum + page.text.length, 0)
    
    if (totalTextLength < 100) {
      console.log('Limited text found, PDF might be image-based. OCR not implemented in this version.')
      // In future: could implement OCR here if needed
    }
    
    return result
  } catch (error) {
    console.error('Error in comprehensive PDF processing:', error)
    throw new Error('Failed to process PDF')
  }
}
