// Modern Storage Service with Supabase Storage and Local Fallback
import { supabaseStorage, SupabaseUploadResult, SupabaseDownloadResult, SupabaseDeleteResult } from './supabase-storage'
import { 
  uploadFileToLocal, 
  getFileFromLocal, 
  deleteFileFromLocal, 
  generatePresignedUrlLocal 
} from './storage-fallback'

// Configuration
const STORAGE_PROVIDER = process.env.NEXT_PUBLIC_STORAGE_PROVIDER || 'supabase'
const USE_SUPABASE = STORAGE_PROVIDER === 'supabase'

// Test Supabase Storage connection on startup (development only)
if (process.env.NODE_ENV === 'development' && USE_SUPABASE) {
  supabaseStorage.ensureBucket().then(bucketReady => {
    if (bucketReady) {
      console.log('✅ Supabase Storage connection verified')
    } else {
      console.warn('⚠️ Supabase Storage connection failed - will use local storage fallback')
    }
  }).catch(console.error)
}

export interface UploadResult {
  success: boolean
  key?: string
  url?: string
  error?: string
  size?: number
}

export interface DownloadResult {
  success: boolean
  data?: Buffer
  error?: string
}

export interface DeleteResult {
  success: boolean
  error?: string
}

/**
 * Generate a unique file key for storage
 */
export function generateFileKey(userId: string, fileName: string, category: string = 'documents'): string {
  const timestamp = Date.now()
  const randomString = Math.random().toString(36).substring(2, 8)
  const fileExtension = fileName.includes('.') ? fileName.split('.').pop() : 'bin'
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_')
  
  return `${category}/${userId}/${timestamp}_${randomString}_${sanitizedFileName}`
}

/**
 * Validate file for upload
 */
export function validateFileForUpload(file: File): { isValid: boolean; errors: string[] } {
  const errors: string[] = []
  
  // Check file size (50MB limit)
  const maxSize = 50 * 1024 * 1024 // 50MB
  if (file.size > maxSize) {
    errors.push(`File size ${file.size} bytes exceeds maximum allowed size of ${maxSize} bytes`)
  }
  
  // Check file type (allow PDFs, text files, JSON)
  const allowedTypes = ['application/pdf', 'text/plain', 'application/json']
  if (!allowedTypes.includes(file.type)) {
    errors.push(`File type ${file.type} is not allowed. Allowed types: ${allowedTypes.join(', ')}`)
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Upload a file to Supabase Storage with local fallback
 */
export async function uploadFileToStorage(
  file: Buffer | File,
  fileName: string,
  contentType: string,
  userId?: string
): Promise<UploadResult> {
  // Try Supabase Storage first, fallback to local storage
  if (USE_SUPABASE) {
    try {
      // Validate file if it's a File object
      if (file instanceof File) {
        const validation = validateFileForUpload(file)
        if (!validation.isValid) {
          return {
            success: false,
            error: `File validation failed: ${validation.errors.join(', ')}`
          }
        }
      }

      // Generate unique key
      const key = generateFileKey(userId || 'anonymous', fileName, 'documents')
      
      // Convert File to Buffer if needed
      let fileBuffer: Buffer | Uint8Array | File = file
      if (file instanceof File) {
        const arrayBuffer = await file.arrayBuffer()
        fileBuffer = Buffer.from(arrayBuffer)
      }

      // Upload using Supabase Storage service
      const result = await supabaseStorage.uploadFile(fileBuffer, key, contentType)
      
      if (result.success) {
        console.log('✅ File uploaded to Supabase Storage successfully:', result.key)
        return {
          success: true,
          key: result.key,
          url: result.publicUrl,
          size: result.size
        }
      } else {
        throw new Error(result.error || 'Upload failed without specific error')
      }
    } catch (error) {
      console.warn('⚠️ Supabase Storage upload failed, falling back to local storage:', error)
      try {
        const localKey = await uploadFileToLocal(
          file instanceof File ? await file.arrayBuffer().then(buf => Buffer.from(buf)) : file as Buffer, 
          fileName, 
          contentType
        )
        return {
          success: true,
          key: localKey,
          url: `/api/files/${localKey}`
        }
      } catch (localError) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Upload failed'
        }
      }
    }
  } else {
    console.log('📁 Using local storage (Supabase Storage not configured)')
    try {
      const localKey = await uploadFileToLocal(
        file instanceof File ? await file.arrayBuffer().then(buf => Buffer.from(buf)) : file as Buffer, 
        fileName, 
        contentType
      )
      return {
        success: true,
        key: localKey,
        url: `/api/files/${localKey}`
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Local upload failed'
      }
    }
  }
}

/**
 * Download a file from Supabase Storage with local fallback
 */
export async function getFileFromStorage(key: string): Promise<DownloadResult> {
  // Try Supabase Storage first, fallback to local storage
  if (USE_SUPABASE) {
    try {
      const result = await supabaseStorage.downloadFile(key)
      
      if (result.success && result.data) {
        return {
          success: true,
          data: result.data
        }
      } else {
        throw new Error(result.error || 'Failed to get file from Supabase Storage')
      }
    } catch (error) {
      console.warn('⚠️ Supabase Storage download failed, trying local storage:', error)
      try {
        const data = await getFileFromLocal(key)
        return {
          success: true,
          data
        }
      } catch (localError) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Download failed'
        }
      }
    }
  } else {
    try {
      const data = await getFileFromLocal(key)
      return {
        success: true,
        data
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Local download failed'
      }
    }
  }
}

/**
 * Delete a file from Supabase Storage with local fallback
 */
export async function deleteFileFromStorage(key: string): Promise<DeleteResult> {
  if (USE_SUPABASE) {
    try {
      const result = await supabaseStorage.deleteFile(key)
      if (result.success) {
        console.log('✅ File deleted from Supabase Storage:', key)
        return { success: true }
      } else {
        throw new Error(result.error || 'Failed to delete from Supabase Storage')
      }
    } catch (error) {
      console.warn('⚠️ Supabase Storage delete failed, trying local storage:', error)
      try {
        await deleteFileFromLocal(key)
        return { success: true }
      } catch (localError) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Delete failed'
        }
      }
    }
  } else {
    try {
      await deleteFileFromLocal(key)
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Local delete failed'
      }
    }
  }
}

/**
 * Generate a signed URL for temporary access to a file
 */
export async function generatePresignedUrl(
  key: string,
  expiresIn: number = 3600,
  filename?: string
): Promise<string | null> {
  // Try Supabase Storage first, fallback to local storage
  if (USE_SUPABASE) {
    try {
      const url = await supabaseStorage.generateSignedUrl(key, expiresIn)
      if (url) {
        return url
      } else {
        throw new Error('Failed to generate signed URL')
      }
    } catch (error) {
      console.warn('⚠️ Supabase Storage signed URL failed, using local fallback:', error)
      try {
        return await generatePresignedUrlLocal(key, expiresIn)
      } catch (localError) {
        console.error('Local presigned URL also failed:', localError)
        return null
      }
    }
  } else {
    try {
      return await generatePresignedUrlLocal(key, expiresIn)
    } catch (error) {
      console.error('Local presigned URL failed:', error)
      return null
    }
  }
}

/**
 * Get public URL for a file (if storage bucket is public)
 */
export function getPublicUrl(key: string): string | null {
  if (USE_SUPABASE) {
    return supabaseStorage.getPublicUrl(key)
  } else {
    // For local storage, return API route
    return `/api/files/${key}`
  }
}

/**
 * Check if a file exists in storage
 */
export async function fileExists(key: string): Promise<boolean> {
  if (USE_SUPABASE) {
    return await supabaseStorage.fileExists(key)
  } else {
    try {
      await getFileFromLocal(key)
      return true
    } catch {
      return false
    }
  }
}

/**
 * List files in storage with optional prefix filter
 */
export async function listFiles(prefix?: string): Promise<string[]> {
  if (USE_SUPABASE) {
    return await supabaseStorage.listFiles(prefix)
  } else {
    // For local storage, this would need to be implemented in storage-fallback
    console.warn('List files not implemented for local storage')
    return []
  }
}

// Legacy function names for backward compatibility
export const uploadFileToS3 = uploadFileToStorage
export const getFileFromS3 = getFileFromStorage
export const deleteFileFromS3 = deleteFileFromStorage

// File validation (enhanced)
export function validateFile(file: File, maxSize: number = 50 * 1024 * 1024) {
  return validateFileForUpload(file)
}

/**
 * Get file metadata without downloading (Supabase Storage doesn't support this directly)
 */
export async function getFileMetadata(key: string): Promise<{
  size?: number;
  lastModified?: Date;
  contentType?: string;
  etag?: string;
} | null> {
  if (USE_SUPABASE) {
    // Supabase Storage doesn't provide metadata without downloading
    // We'd need to implement this by storing metadata separately
    console.warn('File metadata not available in Supabase Storage without download')
    return null
  } else {
    // Local storage doesn't support metadata
    return null
  }
}

/**
 * List files for a user
 */
export async function listUserFiles(userId: string, maxResults: number = 100): Promise<Array<{
  key: string;
  filename: string;
  size: number;
  lastModified: Date;
  contentType?: string;
}>> {
  if (USE_SUPABASE) {
    try {
      const files = await supabaseStorage.listFiles(`documents/${userId}`)
      return files.slice(0, maxResults).map(key => ({
        key,
        filename: key.split('/').pop() || key,
        size: 0, // Would need additional API call to get size
        lastModified: new Date(), // Would need additional API call
        contentType: undefined
      }))
    } catch (error) {
      console.warn('⚠️ Supabase Storage list files failed:', error)
      return []
    }
  } else {
    // Local storage doesn't support listing
    return []
  }
}

/**
 * Copy file within storage
 */
export async function copyFile(sourceKey: string, destinationKey: string): Promise<boolean> {
  if (USE_SUPABASE) {
    try {
      // Supabase Storage doesn't have direct copy - we need to download and re-upload
      const downloadResult = await supabaseStorage.downloadFile(sourceKey)
      if (!downloadResult.success || !downloadResult.data) {
        return false
      }
      
      const uploadResult = await supabaseStorage.uploadFile(
        downloadResult.data, 
        destinationKey, 
        downloadResult.contentType
      )
      
      return uploadResult.success
    } catch (error) {
      console.warn('⚠️ Supabase Storage file copy failed:', error)
      return false
    }
  } else {
    try {
      const fileBuffer = await getFileFromLocal(sourceKey)
      const filename = destinationKey.split('/').pop() || destinationKey
      await uploadFileToLocal(fileBuffer, filename, 'application/pdf')
      return true
    } catch (error) {
      console.warn('⚠️ Local file copy failed:', error)
      return false
    }
  }
}

// Export storage configuration for debugging
export const STORAGE_CONFIG = {
  useSupabase: USE_SUPABASE,
  storageProvider: STORAGE_PROVIDER,
  bucketName: process.env.SUPABASE_STORAGE_BUCKET || 'ai-pdf-documents',
  maxFileSize: 50 * 1024 * 1024, // 50MB
} as const

// Export storage service for direct access
export { supabaseStorage }
export default {
  upload: uploadFileToStorage,
  download: getFileFromStorage,
  delete: deleteFileFromStorage,
  generatePresignedUrl,
  getPublicUrl,
  fileExists,
  listFiles,
  supabaseStorage
}
