import { writeFileSync, readFileSync, unlinkSync, existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'

// Fallback storage for development when S3 is not available
const UPLOADS_DIR = join(process.cwd(), 'uploads')

// Ensure uploads directory exists
if (!existsSync(UPLOADS_DIR)) {
  mkdirSync(UPLOADS_DIR, { recursive: true })
}

export async function uploadFileToLocal(
  file: File | Buffer, 
  fileName: string, 
  contentType: string = 'application/pdf'
): Promise<string> {
  const key = `documents/${Date.now()}-${fileName}`
  const filePath = join(UPLOADS_DIR, key.replace('/', '-'))
  
  let buffer: Buffer
  if (file instanceof File) {
    buffer = Buffer.from(await file.arrayBuffer())
  } else {
    buffer = file
  }
  
  // Ensure the full directory path exists
  const dir = dirname(filePath)
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  
  writeFileSync(filePath, buffer)
  return key
}

export async function getFileFromLocal(key: string): Promise<Buffer> {
  const filePath = join(UPLOADS_DIR, key.replace('/', '-'))
  
  if (!existsSync(filePath)) {
    throw new Error('File not found')
  }
  
  return readFileSync(filePath)
}

export async function deleteFileFromLocal(key: string): Promise<void> {
  const filePath = join(UPLOADS_DIR, key.replace('/', '-'))
  
  if (existsSync(filePath)) {
    unlinkSync(filePath)
  }
}

export async function generatePresignedUrlLocal(key: string, expiresIn: number = 3600): Promise<string> {
  // For local development, return a simple download URL
  return `/api/download/${encodeURIComponent(key)}`
}

// File validation (same as original)
export function validateFile(file: File, maxSize: number = 200 * 1024 * 1024) {
  const errors: string[] = []

  // Check file type
  if (file.type !== 'application/pdf') {
    errors.push('Only PDF files are allowed')
  }

  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size must be less than ${maxSize / (1024 * 1024)}MB`)
  }

  // Check file name
  if (file.name.length > 255) {
    errors.push('File name is too long')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

export function generateFileKey(fileName: string): string {
  // Remove any unsafe characters and add timestamp
  const cleanName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_')
  return `documents/${Date.now()}-${cleanName}`
}
