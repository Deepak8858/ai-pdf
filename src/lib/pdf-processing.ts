// PDF text extraction helpers with multiple extraction methods

export interface PDFPage {
  pageNumber: number;
  text: string;
  images?: string[];
}

export interface PDFProcessingResult {
  pages: PDFPage[];
  metadata: {
    title?: string;
    author?: string;
    subject?: string;
    creator?: string;
    producer?: string;
    creationDate?: Date;
    modDate?: Date;
    pageCount: number;
  };
  method: 'pdf-parse' | 'pdfjs-dist' | 'fallback';
}

/**
 * Extract text from a PDF buffer using pdf-parse (more reliable for Node.js)
 */
async function extractWithPdfParse(pdfBuffer: Buffer): Promise<PDFProcessingResult> {
  try {
    console.log('Attempting extraction with pdf-parse...');
    const pdf = await import('pdf-parse');
    const result = await pdf.default(pdfBuffer);
    
    const pages: PDFPage[] = [];
    const text = result.text || '';
    
    // Split text into pages (approximate)
    const pageTexts = text.split('\f'); // Form feed character often separates pages
    
    pageTexts.forEach((pageText, index) => {
      if (pageText.trim()) {
        pages.push({
          pageNumber: index + 1,
          text: cleanExtractedText(pageText)
        });
      }
    });
    
    // If no page breaks found, treat as single page
    if (pages.length === 0 && text.trim()) {
      pages.push({
        pageNumber: 1,
        text: cleanExtractedText(text)
      });
    }

    return {
      pages,
      metadata: {
        pageCount: result.numpages || pages.length,
        title: result.info?.Title || 'PDF Document',
        author: result.info?.Author,
        subject: result.info?.Subject,
        creator: result.info?.Creator,
        producer: result.info?.Producer,
        creationDate: result.info?.CreationDate ? new Date(result.info.CreationDate) : undefined,
        modDate: result.info?.ModDate ? new Date(result.info.ModDate) : undefined,
      },
      method: 'pdf-parse'
    };
  } catch (error) {
    console.error('pdf-parse extraction failed:', error);
    throw error;
  }
}

/**
 * Extract text from a PDF buffer using pdfjs-dist (fallback)
 */
async function extractWithPdfJs(pdfBuffer: Buffer): Promise<PDFProcessingResult> {
  try {
    console.log('Attempting extraction with pdfjs-dist...');
    
    // Use pdfjs-dist with explicit worker disabling
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

    // Completely disable worker functionality
    if ((pdfjs as any).GlobalWorkerOptions) {
      (pdfjs as any).GlobalWorkerOptions.workerSrc = '';
    }

    // Convert buffer to Uint8Array
    const uint8Array = new Uint8Array(pdfBuffer);

    // Use most restrictive loading options to force non-worker mode
    const loadingOptions: any = {
      data: uint8Array,
      disableWorker: true,
      // Force disable all worker-related functionality
      useSystemFonts: false,
      isEvalSupported: false,  // Disable eval to force simple mode
      disableFontFace: true,
      disableAutoFetch: true,
      disableStream: true,
      stopAtErrors: false,      // Continue on errors
      verbosity: 0,             // Minimal logging
      standardFontDataUrl: null // No external font loading
    };

    // Load the PDF document
    const pdf = await pdfjs.getDocument(loadingOptions).promise;
    console.log(`PDF loaded successfully with ${pdf.numPages} pages`);

    // Extract text from all pages
    const pages: PDFPage[] = [];
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      
      // Extract text items and join them
      const pageText = textContent.items
        .map((item: any) => {
          if ('str' in item) {
            return item.str;
          }
          return '';
        })
        .join(' ');
      
      pages.push({
        pageNumber: i,
        text: cleanExtractedText(pageText)
      });
    }

    // Get basic metadata
    let metadata: any = {
      pageCount: pdf.numPages,
      title: 'PDF Document',
    };

    try {
      // Try to get additional metadata if available
      const pdfMetadata = await pdf.getMetadata();
      if (pdfMetadata?.info) {
        const info = pdfMetadata.info as any;
        metadata = {
          pageCount: pdf.numPages,
          title: info.Title || 'PDF Document',
          author: info.Author,
          subject: info.Subject,
          creator: info.Creator,
          producer: info.Producer,
          creationDate: info.CreationDate ? new Date(info.CreationDate) : undefined,
          modDate: info.ModDate ? new Date(info.ModDate) : undefined,
        };
      }
    } catch (metadataError) {
      console.warn('Could not extract detailed metadata:', metadataError);
    }

    console.log(`PDF processed: ${pages.length} pages extracted`);
    console.log('Extracted metadata:', metadata);

    return {
      pages,
      metadata,
      method: 'pdfjs-dist'
    };
  } catch (error) {
    console.error('pdfjs-dist extraction failed:', error);
    throw error;
  }
}

/**
 * Extract text from a PDF buffer (with multiple fallback methods)
 */
export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<PDFProcessingResult> {
  try {
    console.log(`Processing PDF buffer of ${pdfBuffer.length} bytes...`);

    // Method 1: Try pdf-parse first (most reliable for Node.js)
    try {
      return await extractWithPdfParse(pdfBuffer);
    } catch (pdfParseError) {
      console.warn('pdf-parse failed, trying pdfjs-dist:', pdfParseError);
    }

    // Method 2: Try pdfjs-dist as fallback
    try {
      return await extractWithPdfJs(pdfBuffer);
    } catch (pdfjsError) {
      console.warn('pdfjs-dist failed, using fallback method:', pdfjsError);
    }

    // Method 3: Fallback with basic metadata
    console.log('All PDF extraction methods failed, using fallback');
    return {
      pages: [{
        pageNumber: 1,
        text: 'Unable to extract text from this PDF. The document may be scanned, encrypted, or corrupted. Please try uploading a different PDF or contact support.'
      }],
      metadata: {
        pageCount: 1,
        title: 'PDF Document (Extraction Failed)'
      },
      method: 'fallback'
    };

  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    // Provide a concise, stable error message for API consumers
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to extract text from PDF: ${message}`);
  }
}

/**
 * Process PDF with OCR for scanned documents
 */
export async function processPDFWithOCR(pdfBuffer: Buffer): Promise<PDFProcessingResult> {
  try {
    console.log('Processing PDF with OCR fallback...');
    
    // First try regular text extraction
    const regularResult = await extractTextFromPDF(pdfBuffer);
    
    // Check if we got meaningful text (more than just whitespace/minimal content)
    const totalText = regularResult.pages.map((p: PDFPage) => p.text).join('').trim();
    if (totalText.length > 50) { // Lowered threshold for better detection
      console.log(`PDF contains extractable text (${totalText.length} chars), skipping OCR`);
      return regularResult;
    }
    
    console.log('PDF appears to be scanned or empty, would need OCR...');
    
    // For now, return the regular result with a note
    // TODO: Implement image conversion and OCR processing with libraries like tesseract.js
    return {
      ...regularResult,
      pages: regularResult.pages.map((page: PDFPage) => ({
        ...page,
        text: page.text || '[Scanned document detected - OCR processing would be needed for text extraction]'
      })),
      method: 'fallback'
    };
  } catch (error) {
    console.error('Error processing PDF with OCR:', error);
    throw new Error(`Failed to process PDF with OCR: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Split large text into chunks for embedding
 */
export function splitTextIntoChunks(text: string, maxChunkSize: number = 1000): string[] {
  const sentences = text.split(/[.!?]+/);
  const chunks: string[] = [];
  let currentChunk = '';
  
  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;
    
    const sentenceWithPunctuation = trimmedSentence + '.';
    
    if (currentChunk.length + sentenceWithPunctuation.length <= maxChunkSize) {
      currentChunk += (currentChunk ? ' ' : '') + sentenceWithPunctuation;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      currentChunk = sentenceWithPunctuation;
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk);
  }
  
  return chunks;
}

/**
 * Clean and normalize extracted text
 */
export function cleanExtractedText(text: string): string {
  return text
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/\n\s*\n/g, '\n') // Replace multiple newlines with single newline
    .trim();
}
