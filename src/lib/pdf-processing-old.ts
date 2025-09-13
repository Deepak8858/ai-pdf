import { createWorker } from 'tesseract.js'

// Dynamically import pdfjs-dist for server-side compatibility
let pdfjsLib: any = null

async function getPdfJs() {
  if (!pdfjsLib) {
    try {
      // Server-side: use legacy build with proper worker setup
      pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')
      
      // Set up the worker properly for server-side processing
      // Use a simple fallback that doesn't require external files
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'data:application/javascript;base64,IyMgPGZha2Ugd29ya2VyPg=='
    } catch (error) {
      console.error('Failed to load PDF.js:', error)
      throw new Error('PDF.js library could not be loaded')
    }
  }
  return pdfjsLib
}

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

export async function extractTextFromPDF(buffer: Buffer): Promise<PDFProcessingResult> {
  try {
    const pdfJs = await getPdfJs()
    // Convert Buffer to Uint8Array for pdf.js compatibility
    const uint8Array = new Uint8Array(buffer)
    const pdf = await pdfJs.getDocument({ data: uint8Array }).promise
    const pages: PDFPage[] = []

    // Extract metadata
    const metadata = await pdf.getMetadata()

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const textContent = await page.getTextContent()
      
      const text = textContent.items
        .map((item: any) => item.str)
        .join(' ')

      pages.push({
        pageNumber: i,
        text: text.trim(),
      })
    }

    return {
      pages,
      metadata: {
        title: (metadata.info as any)?.Title || '',
        author: (metadata.info as any)?.Author || '',
        subject: (metadata.info as any)?.Subject || '',
        creator: (metadata.info as any)?.Creator || '',
        producer: (metadata.info as any)?.Producer || '',
        creationDate: (metadata.info as any)?.CreationDate || null,
        modDate: (metadata.info as any)?.ModDate || null,
        pageCount: pdf.numPages,
      },
    }
  } catch (error) {
    console.error('Error extracting text from PDF:', error)
    throw new Error('Failed to extract text from PDF')
  }
}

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

export async function extractImagesFromPDF(buffer: Buffer): Promise<string[]> {
  try {
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
    const images: string[] = []

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const operatorList = await page.getOperatorList()

      for (let j = 0; j < operatorList.fnArray.length; j++) {
        if (operatorList.fnArray[j] === pdfjsLib.OPS.paintImageXObject) {
          const imageName = operatorList.argsArray[j][0]
          
          try {
            const image = await page.objs.get(imageName)
            if (image) {
              // Convert image to base64
              const canvas = document.createElement('canvas')
              const context = canvas.getContext('2d')
              if (context && image instanceof ImageData) {
                canvas.width = image.width
                canvas.height = image.height
                context.putImageData(image, 0, 0)
                images.push(canvas.toDataURL())
              }
            }
          } catch (imageError) {
            console.warn('Error extracting image:', imageError)
          }
        }
      }
    }

    return images
  } catch (error) {
    console.error('Error extracting images from PDF:', error)
    return []
  }
}

export function extractTabularData(text: string): string[][] {
  const lines = text.split('\n')
  const tables: string[][] = []
  
  for (const line of lines) {
    // Simple heuristic: if line contains multiple spaces or tabs, treat as table row
    if (line.includes('\t') || /\s{3,}/.test(line)) {
      const columns = line.split(/\t|\s{3,}/).filter(col => col.trim())
      if (columns.length > 1) {
        tables.push(columns)
      }
    }
  }
  
  return tables
}

export function detectLanguage(text: string): string {
  // Simple language detection heuristics
  const sample = text.substring(0, 1000).toLowerCase()
  
  // Character frequency analysis for common languages
  const languagePatterns = {
    en: /[a-z]/g,
    es: /[ñáéíóúü]/g,
    fr: /[àâäçéèêëïîôöùûüÿ]/g,
    de: /[äöüß]/g,
    it: /[àèéìíîòóù]/g,
  }

  let bestMatch = 'en'
  let highestScore = 0

  for (const [lang, pattern] of Object.entries(languagePatterns)) {
    const matches = sample.match(pattern)
    const score = matches ? matches.length / sample.length : 0
    
    if (score > highestScore) {
      highestScore = score
      bestMatch = lang
    }
  }

  return bestMatch
}

export function generatePDFSummary(pages: PDFPage[], maxLength: number = 500): string {
  const fullText = pages.map(page => page.text).join(' ')
  
  if (fullText.length <= maxLength) {
    return fullText
  }

  // Extract first few sentences up to maxLength
  const sentences = fullText.split(/[.!?]+/)
  let summary = ''
  
  for (const sentence of sentences) {
    if (summary.length + sentence.length > maxLength) {
      break
    }
    summary += sentence + '. '
  }
  
  return summary.trim()
}
