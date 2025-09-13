import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const bucketName = process.env.SUPABASE_STORAGE_BUCKET || 'ai-pdf-documents';

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing required Supabase environment variables');
}

// Create Supabase client with service role key for storage operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

export interface SupabaseUploadResult {
  success: boolean;
  key?: string;
  publicUrl?: string;
  error?: string;
  size?: number;
}

export interface SupabaseDownloadResult {
  success: boolean;
  data?: Buffer;
  error?: string;
  contentType?: string;
}

export interface SupabaseDeleteResult {
  success: boolean;
  error?: string;
}

export class SupabaseStorageService {
  private readonly bucketName: string;

  constructor(bucket: string = bucketName) {
    this.bucketName = bucket;
  }

  /**
   * Ensure the storage bucket exists, create if it doesn't
   */
  async ensureBucket(): Promise<boolean> {
    try {
      // First check if bucket exists
      const { data: buckets, error: listError } = await supabase.storage.listBuckets();
      
      if (listError) {
        console.error('Failed to list buckets:', listError);
        return false;
      }

      const bucketExists = buckets?.some(bucket => bucket.name === this.bucketName);
      
      if (!bucketExists) {
        // Create the bucket with public access
        const { error: createError } = await supabase.storage.createBucket(this.bucketName, {
          public: true,
          allowedMimeTypes: ['application/pdf', 'text/plain', 'application/json'],
          fileSizeLimit: 50 * 1024 * 1024 // 50MB limit
        });

        if (createError) {
          console.error('Failed to create bucket:', createError);
          return false;
        }

        console.log(`Created storage bucket: ${this.bucketName}`);
      }

      return true;
    } catch (error) {
      console.error('Error ensuring bucket exists:', error);
      return false;
    }
  }

  /**
   * Upload a file to Supabase Storage
   */
  async uploadFile(
    file: Buffer | Uint8Array | File, 
    key: string, 
    contentType?: string
  ): Promise<SupabaseUploadResult> {
    try {
      // Ensure bucket exists
      const bucketReady = await this.ensureBucket();
      if (!bucketReady) {
        return {
          success: false,
          error: 'Failed to ensure storage bucket exists'
        };
      }

      // Determine content type if not provided
      if (!contentType) {
        if (key.endsWith('.pdf')) {
          contentType = 'application/pdf';
        } else if (key.endsWith('.txt')) {
          contentType = 'text/plain';
        } else if (key.endsWith('.json')) {
          contentType = 'application/json';
        } else {
          contentType = 'application/octet-stream';
        }
      }

      // Upload file to Supabase Storage
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .upload(key, file, {
          contentType,
          upsert: true // Allow overwriting existing files
        });

      if (error) {
        console.error('Supabase upload error:', error);
        return {
          success: false,
          error: error.message
        };
      }

      // Get public URL for the uploaded file
      const { data: urlData } = supabase.storage
        .from(this.bucketName)
        .getPublicUrl(key);

      return {
        success: true,
        key: data.path,
        publicUrl: urlData.publicUrl,
        size: file instanceof Buffer ? file.length : 
              file instanceof Uint8Array ? file.length : 
              file.size || 0
      };

    } catch (error) {
      console.error('Upload failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown upload error'
      };
    }
  }

  /**
   * Download a file from Supabase Storage
   */
  async downloadFile(key: string): Promise<SupabaseDownloadResult> {
    try {
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .download(key);

      if (error) {
        console.error('Supabase download error:', error);
        return {
          success: false,
          error: error.message
        };
      }

      if (!data) {
        return {
          success: false,
          error: 'No data received from Supabase Storage'
        };
      }

      // Convert Blob to Buffer
      const arrayBuffer = await data.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      return {
        success: true,
        data: buffer,
        contentType: data.type || 'application/octet-stream'
      };

    } catch (error) {
      console.error('Download failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown download error'
      };
    }
  }

  /**
   * Delete a file from Supabase Storage
   */
  async deleteFile(key: string): Promise<SupabaseDeleteResult> {
    try {
      const { error } = await supabase.storage
        .from(this.bucketName)
        .remove([key]);

      if (error) {
        console.error('Supabase delete error:', error);
        return {
          success: false,
          error: error.message
        };
      }

      return {
        success: true
      };

    } catch (error) {
      console.error('Delete failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown delete error'
      };
    }
  }

  /**
   * Generate a signed URL for temporary access to a private file
   */
  async generateSignedUrl(key: string, expiresIn: number = 3600): Promise<string | null> {
    try {
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .createSignedUrl(key, expiresIn);

      if (error) {
        console.error('Failed to generate signed URL:', error);
        return null;
      }

      return data.signedUrl;

    } catch (error) {
      console.error('Error generating signed URL:', error);
      return null;
    }
  }

  /**
   * Get public URL for a file (if bucket is public)
   */
  getPublicUrl(key: string): string {
    const { data } = supabase.storage
      .from(this.bucketName)
      .getPublicUrl(key);

    return data.publicUrl;
  }

  /**
   * List files in the bucket with optional prefix filter
   */
  async listFiles(prefix?: string): Promise<string[]> {
    try {
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .list(prefix || '', {
          limit: 100,
          offset: 0
        });

      if (error) {
        console.error('Failed to list files:', error);
        return [];
      }

      return data?.map(file => prefix ? `${prefix}/${file.name}` : file.name) || [];

    } catch (error) {
      console.error('Error listing files:', error);
      return [];
    }
  }

  /**
   * Check if a file exists in storage
   */
  async fileExists(key: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .download(key);

      // If we can download it, it exists
      return !error && !!data;

    } catch (error) {
      return false;
    }
  }
}

// Export a default instance
export const supabaseStorage = new SupabaseStorageService();

// Export the service class and utilities
export default SupabaseStorageService;
