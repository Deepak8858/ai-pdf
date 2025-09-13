// AWS SDK v3 Configuration with Modern Best Practices
import { S3Client, S3ClientConfig } from '@aws-sdk/client-s3';
import { 
  fromEnv, 
  fromContainerMetadata, 
  fromInstanceMetadata,
  fromWebToken
} from '@aws-sdk/credential-providers';

// Environment validation
const validateEnvironment = () => {
  const required = {
    AWS_REGION: process.env.AWS_REGION,
    AWS_S3_BUCKET_NAME: process.env.AWS_S3_BUCKET,
  };

  const missing = Object.entries(required)
    .filter(([_, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return required;
};

// Advanced credential provider with automatic fallback
const getCredentialProvider = () => {
  // Production: Use IAM roles (recommended)
  if (process.env.AWS_EXECUTION_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    console.log('🔒 Using container/lambda credentials');
    return fromContainerMetadata({
      timeout: 5000,
      maxRetries: 3,
    });
  }

  // EC2: Use instance metadata
  if (process.env.AWS_REGION && !process.env.AWS_ACCESS_KEY_ID && !process.env.AWS_WEB_IDENTITY_TOKEN_FILE) {
    console.log('🔒 Using EC2 instance metadata credentials');
    return fromInstanceMetadata({
      timeout: 5000,
      maxRetries: 3,
    });
  }

  // OIDC: Use web identity token (for GitHub Actions, etc.)
  if (process.env.AWS_WEB_IDENTITY_TOKEN_FILE && process.env.AWS_ROLE_ARN) {
    console.log('🔒 Using web identity token credentials');
    return fromWebToken({
      webIdentityToken: process.env.AWS_WEB_IDENTITY_TOKEN_FILE,
      roleArn: process.env.AWS_ROLE_ARN,
      roleSessionName: 'ai-pdf-session',
    });
  }

  // Development: Use access keys
  if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
    console.log('🔒 Using environment credentials (development)');
    return fromEnv();
  }

  throw new Error('No valid AWS credentials found. Please configure AWS_ACCESS_KEY_ID/SECRET or use IAM roles.');
};

// Initialize environment
const env = validateEnvironment();

// S3 Client Configuration with Performance Optimizations
const s3Config: S3ClientConfig = {
  region: env.AWS_REGION,
  credentials: getCredentialProvider(),
  
  // Performance optimizations
  maxAttempts: 3,
  retryMode: 'adaptive',
  
  // Use Transfer Acceleration if enabled
  useAccelerateEndpoint: process.env.AWS_S3_ACCELERATE === 'true',
  
  // Force path style for compatibility (disable for production)
  forcePathStyle: process.env.AWS_S3_FORCE_PATH_STYLE === 'true',
  
  // Dual stack support (IPv4 + IPv6)
  useDualstackEndpoint: process.env.AWS_S3_DUALSTACK === 'true',
  
  // Custom endpoint for local testing (LocalStack, etc.)
  ...(process.env.AWS_S3_ENDPOINT && {
    endpoint: process.env.AWS_S3_ENDPOINT,
    forcePathStyle: true,
  }),
};

// Create optimized S3 client
export const s3Client = new S3Client(s3Config);

// Export configuration constants
export const AWS_CONFIG = {
  REGION: env.AWS_REGION,
  BUCKET_NAME: env.AWS_S3_BUCKET_NAME as string,
  USE_S3: !!(process.env.AWS_ACCESS_KEY_ID || process.env.AWS_EXECUTION_ENV || process.env.AWS_WEB_IDENTITY_TOKEN_FILE),
  ACCELERATE: process.env.AWS_S3_ACCELERATE === 'true',
  MULTIPART_THRESHOLD: parseInt(process.env.AWS_S3_MULTIPART_THRESHOLD || '100') * 1024 * 1024, // 100MB default
  MAX_FILE_SIZE: parseInt(process.env.AWS_S3_MAX_FILE_SIZE || '200') * 1024 * 1024, // 200MB default
  PRESIGNED_URL_EXPIRY: parseInt(process.env.AWS_S3_PRESIGNED_EXPIRY || '3600'), // 1 hour default
} as const;

// Health check function
export const testS3Connection = async (): Promise<boolean> => {
  try {
    const { ListBucketsCommand } = await import('@aws-sdk/client-s3');
    await s3Client.send(new ListBucketsCommand({}));
    return true;
  } catch (error) {
    console.error('S3 connection test failed:', error);
    return false;
  }
};

// Development utilities
if (process.env.NODE_ENV === 'development') {
  console.log('🔧 AWS Configuration:', {
    region: AWS_CONFIG.REGION,
    bucket: AWS_CONFIG.BUCKET_NAME,
    useS3: AWS_CONFIG.USE_S3,
    accelerate: AWS_CONFIG.ACCELERATE,
    endpoint: process.env.AWS_S3_ENDPOINT || 'default',
  });
}
