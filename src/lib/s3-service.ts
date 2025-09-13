// Modern S3 Service with AWS SDK v3 - Enhanced Performance & Security
import { 
  PutObjectCommand, 
  GetObjectCommand, 
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  CopyObjectCommand,
  GetBucketVersioningCommand,
  RestoreObjectCommand,
  PutBucketCorsCommand,
  GetObjectAttributesCommand,
  type PutObjectCommandInput,
  type GetObjectCommandInput,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Upload } from '@aws-sdk/lib-storage';
import { s3Client, AWS_CONFIG } from './aws-config';

// Enhanced file metadata interface
export interface FileMetadata {
  filename: string;
  contentType: string;
  size: number;
  userId?: string;
  tags?: Record<string, string>;
  encryption?: 'AES256' | 'aws:kms';
  storageClass?: 'STANDARD' | 'STANDARD_IA' | 'INTELLIGENT_TIERING' | 'GLACIER' | 'DEEP_ARCHIVE';
}

// Upload result interface
export interface UploadResult {
  success: boolean;
  key: string;
  etag?: string;
  location: string;
  size?: number;
  versionId?: string;
}

// Download result interface
export interface DownloadResult {
  success: boolean;
  body: ReadableStream | Uint8Array | Buffer;
  contentType?: string;
  contentLength?: number;
  lastModified?: Date;
  metadata?: Record<string, string>;
  etag?: string;
}

export class S3Service {
  
  /**
   * Upload file with automatic multipart for large files
   */
  static async uploadFile(
    key: string,
    file: Buffer | Uint8Array | File | ReadableStream,
    metadata: FileMetadata
  ): Promise<UploadResult> {
    try {
      // Determine if we should use multipart upload
      const fileSize = metadata.size;
      const useMultipart = fileSize > AWS_CONFIG.MULTIPART_THRESHOLD;

      if (useMultipart) {
        return await this.uploadLargeFile(key, file, metadata);
      } else {
        return await this.uploadSmallFile(key, file, metadata);
      }
    } catch (error) {
      console.error('S3 upload error:', error);
      throw new Error(`Failed to upload to S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upload small files using PutObject
   */
  private static async uploadSmallFile(
    key: string,
    file: Buffer | Uint8Array | File | ReadableStream,
    metadata: FileMetadata
  ): Promise<UploadResult> {
    const putObjectParams: PutObjectCommandInput = {
      Bucket: AWS_CONFIG.BUCKET_NAME,
      Key: key,
      Body: file,
      ContentType: metadata.contentType,
      ServerSideEncryption: metadata.encryption || 'AES256',
      StorageClass: metadata.storageClass || 'STANDARD_IA',
      Metadata: {
        'original-filename': metadata.filename,
        'upload-timestamp': new Date().toISOString(),
        'user-id': metadata.userId || 'anonymous',
        ...metadata.tags,
      },
      // Cache control for PDFs
      CacheControl: 'max-age=31536000', // 1 year
      // Content disposition for proper download handling
      ContentDisposition: `inline; filename="${metadata.filename}"`,
    };

    const command = new PutObjectCommand(putObjectParams);
    const response = await s3Client.send(command);

    return {
      success: true,
      key,
      etag: response.ETag,
      location: `https://${AWS_CONFIG.BUCKET_NAME}.s3.${AWS_CONFIG.REGION}.amazonaws.com/${key}`,
      size: metadata.size,
      versionId: response.VersionId,
    };
  }

  /**
   * Upload large files using multipart upload with @aws-sdk/lib-storage
   */
  private static async uploadLargeFile(
    key: string,
    file: Buffer | Uint8Array | File | ReadableStream,
    metadata: FileMetadata
  ): Promise<UploadResult> {
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Key: key,
        Body: file,
        ContentType: metadata.contentType,
        ServerSideEncryption: metadata.encryption || 'AES256',
        StorageClass: metadata.storageClass || 'STANDARD_IA',
        Metadata: {
          'original-filename': metadata.filename,
          'upload-timestamp': new Date().toISOString(),
          'user-id': metadata.userId || 'anonymous',
          'multipart-upload': 'true',
          ...metadata.tags,
        },
        CacheControl: 'max-age=31536000',
        ContentDisposition: `inline; filename="${metadata.filename}"`,
      },
      // Configure multipart upload
      partSize: 1024 * 1024 * 10, // 10MB parts
      leavePartsOnError: false, // Clean up failed uploads
      queueSize: 4, // Parallel uploads
    });

    // Monitor upload progress (optional)
    upload.on('httpUploadProgress', (progress) => {
      if (progress.total && progress.loaded) {
        const percentage = Math.round((progress.loaded / progress.total) * 100);
        console.log(`Upload progress: ${percentage}% (${progress.loaded}/${progress.total} bytes)`);
      }
    });

    const response = await upload.done();

    return {
      success: true,
      key,
      etag: response.ETag,
      location: response.Location || `https://${AWS_CONFIG.BUCKET_NAME}.s3.${AWS_CONFIG.REGION}.amazonaws.com/${key}`,
      size: metadata.size,
      versionId: response.VersionId,
    };
  }

  /**
   * Get file with streaming support
   */
  static async getFile(key: string, range?: string): Promise<DownloadResult> {
    try {
      const getObjectParams: GetObjectCommandInput = {
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Key: key,
        ...(range && { Range: range }),
      };

      const command = new GetObjectCommand(getObjectParams);
      const response = await s3Client.send(command);

      return {
        success: true,
        body: response.Body as ReadableStream,
        contentType: response.ContentType,
        contentLength: response.ContentLength,
        lastModified: response.LastModified,
        metadata: response.Metadata,
        etag: response.ETag,
      };
    } catch (error) {
      console.error('S3 get error:', error);
      throw new Error(`Failed to get from S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Convert stream to buffer (utility function)
   */
  static async streamToBuffer(stream: ReadableStream): Promise<Buffer> {
    const chunks: Uint8Array[] = [];
    const reader = stream.getReader();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    return Buffer.concat(chunks);
  }

  /**
   * Delete file with version support
   */
  static async deleteFile(key: string, versionId?: string): Promise<{ success: boolean; key: string }> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Key: key,
        ...(versionId && { VersionId: versionId }),
      });

      await s3Client.send(command);
      return { success: true, key };
    } catch (error) {
      console.error('S3 delete error:', error);
      throw new Error(`Failed to delete from S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Check if file exists and get metadata
   */
  static async fileExists(key: string): Promise<{
    exists: boolean;
    metadata?: {
      size?: number;
      lastModified?: Date;
      contentType?: string;
      etag?: string;
      storageClass?: string;
    };
  }> {
    try {
      const command = new HeadObjectCommand({
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Key: key,
      });

      const response = await s3Client.send(command);
      
      return {
        exists: true,
        metadata: {
          size: response.ContentLength,
          lastModified: response.LastModified,
          contentType: response.ContentType,
          etag: response.ETag,
          storageClass: response.StorageClass,
        },
      };
    } catch (error: any) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return { exists: false };
      }
      throw error;
    }
  }

  /**
   * Generate presigned URL for uploads
   */
  static async generateUploadUrl(
    key: string,
    metadata: Partial<FileMetadata>,
    expiresIn: number = AWS_CONFIG.PRESIGNED_URL_EXPIRY
  ): Promise<{ success: boolean; url: string; key: string; expiresIn: number; fields?: Record<string, string> }> {
    try {
      const command = new PutObjectCommand({
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Key: key,
        ContentType: metadata.contentType,
        ServerSideEncryption: metadata.encryption || 'AES256',
        StorageClass: metadata.storageClass || 'STANDARD_IA',
        ...(metadata.tags && { Metadata: metadata.tags }),
      });

      const url = await getSignedUrl(s3Client, command, { expiresIn });
      
      return { 
        success: true, 
        url, 
        key, 
        expiresIn 
      };
    } catch (error) {
      console.error('Presigned upload URL error:', error);
      throw new Error(`Failed to generate upload URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate presigned URL for downloads
   */
  static async generateDownloadUrl(
    key: string, 
    expiresIn: number = AWS_CONFIG.PRESIGNED_URL_EXPIRY,
    filename?: string
  ): Promise<{ success: boolean; url: string; key: string; expiresIn: number }> {
    try {
      const command = new GetObjectCommand({
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Key: key,
        ...(filename && { 
          ResponseContentDisposition: `attachment; filename="${filename}"` 
        }),
      });

      const url = await getSignedUrl(s3Client, command, { expiresIn });
      
      return { 
        success: true, 
        url, 
        key, 
        expiresIn 
      };
    } catch (error) {
      console.error('Presigned download URL error:', error);
      throw new Error(`Failed to generate download URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * List files with advanced filtering and pagination
   */
  static async listFiles(options: {
    prefix?: string;
    maxKeys?: number;
    continuationToken?: string;
    delimiter?: string;
    startAfter?: string;
  } = {}): Promise<{
    success: boolean;
    files: Array<{
      key: string;
      size: number;
      lastModified: Date;
      etag: string;
      storageClass?: string;
    }>;
    count: number;
    truncated: boolean;
    nextToken?: string;
    commonPrefixes?: string[];
  }> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Prefix: options.prefix,
        MaxKeys: options.maxKeys || 1000,
        ContinuationToken: options.continuationToken,
        Delimiter: options.delimiter,
        StartAfter: options.startAfter,
      });

      const response = await s3Client.send(command);
      
      const files = (response.Contents || []).map(obj => ({
        key: obj.Key!,
        size: obj.Size!,
        lastModified: obj.LastModified!,
        etag: obj.ETag!,
        storageClass: obj.StorageClass,
      }));

      return {
        success: true,
        files,
        count: response.KeyCount || 0,
        truncated: response.IsTruncated || false,
        nextToken: response.NextContinuationToken,
        commonPrefixes: response.CommonPrefixes?.map(p => p.Prefix!),
      };
    } catch (error) {
      console.error('S3 list error:', error);
      throw new Error(`Failed to list S3 objects: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Copy file within S3 or between buckets
   */
  static async copyFile(
    sourceKey: string,
    destinationKey: string,
    destinationBucket?: string
  ): Promise<{ success: boolean; key: string; etag?: string }> {
    try {
      const command = new CopyObjectCommand({
        Bucket: destinationBucket || AWS_CONFIG.BUCKET_NAME,
        CopySource: `${AWS_CONFIG.BUCKET_NAME}/${sourceKey}`,
        Key: destinationKey,
        MetadataDirective: 'COPY',
      });

      const response = await s3Client.send(command);
      
      return {
        success: true,
        key: destinationKey,
        etag: response.CopyObjectResult?.ETag,
      };
    } catch (error) {
      console.error('S3 copy error:', error);
      throw new Error(`Failed to copy S3 object: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get object attributes (metadata without downloading)
   */
  static async getObjectAttributes(key: string): Promise<{
    size?: number;
    checksum?: Record<string, string>;
    objectParts?: { totalPartsCount?: number; partNumberMarker?: number };
    storageClass?: string;
    etag?: string;
  }> {
    try {
      const command = new GetObjectAttributesCommand({
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Key: key,
        ObjectAttributes: ['ObjectSize', 'Checksum', 'ObjectParts', 'StorageClass', 'ETag'],
      });

      const response = await s3Client.send(command);
      
      return {
        size: response.ObjectSize,
        checksum: response.Checksum as Record<string, string>,
        objectParts: {
          totalPartsCount: response.ObjectParts?.TotalPartsCount,
          partNumberMarker: response.ObjectParts?.PartNumberMarker ? parseInt(response.ObjectParts.PartNumberMarker) : undefined,
        },
        storageClass: response.StorageClass,
        etag: response.ETag,
      };
    } catch (error) {
      console.error('S3 get object attributes error:', error);
      throw new Error(`Failed to get object attributes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Batch delete multiple files
   */
  static async deleteMultipleFiles(keys: string[]): Promise<{
    success: boolean;
    deleted: string[];
    errors: Array<{ key: string; error: string }>;
  }> {
    const { DeleteObjectsCommand } = await import('@aws-sdk/client-s3');
    
    try {
      const command = new DeleteObjectsCommand({
        Bucket: AWS_CONFIG.BUCKET_NAME,
        Delete: {
          Objects: keys.map(key => ({ Key: key })),
          Quiet: false,
        },
      });

      const response = await s3Client.send(command);
      
      return {
        success: true,
        deleted: response.Deleted?.map(obj => obj.Key!) || [],
        errors: response.Errors?.map(err => ({
          key: err.Key!,
          error: `${err.Code}: ${err.Message}`,
        })) || [],
      };
    } catch (error) {
      console.error('S3 batch delete error:', error);
      throw new Error(`Failed to delete multiple objects: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

// Utility functions
export const generateFileKey = (userId: string, filename: string, prefix?: string): string => {
  const timestamp = Date.now();
  const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');
  const basePath = prefix ? `${prefix}/${userId}` : userId;
  return `${basePath}/${timestamp}-${sanitizedFilename}`;
};

export const parseS3Url = (url: string): { bucket: string; key: string } | null => {
  const match = url.match(/https:\/\/([^.]+)\.s3\.([^.]+)\.amazonaws\.com\/(.+)/);
  if (match) {
    return { bucket: match[1], key: decodeURIComponent(match[3]) };
  }
  return null;
};

export const validateFileForUpload = (
  file: File, 
  maxSize: number = AWS_CONFIG.MAX_FILE_SIZE,
  allowedTypes: string[] = ['application/pdf']
): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Check file type
  if (!allowedTypes.includes(file.type)) {
    errors.push(`File type ${file.type} is not allowed. Allowed types: ${allowedTypes.join(', ')}`);
  }

  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size ${(file.size / 1024 / 1024).toFixed(2)}MB exceeds maximum ${(maxSize / 1024 / 1024)}MB`);
  }

  // Check file name
  if (file.name.length > 255) {
    errors.push('Filename is too long (max 255 characters)');
  }

  // Check for dangerous file extensions
  const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com'];
  const hasSecureExtension = dangerousExtensions.some(ext => 
    file.name.toLowerCase().endsWith(ext)
  );
  
  if (hasSecureExtension) {
    errors.push('File type is not allowed for security reasons');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};
