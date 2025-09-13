export interface User {
  id: string
  email: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  stripe_price_id: string | null
  stripe_current_period_end: string | null
}

export interface Document {
  id: string
  user_id: string
  file_name: string
  file_key: string
  upload_status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED'
  page_count: number
  created_at: string
}

export interface Plan {
  name: string
  description: string
  price: number
  priceId: string
  features: string[]
  limits: {
    documents: number
    fileSize: number
    apiCalls: number
  }
}

export interface UploadResponse {
  success: boolean
  documentId?: string
  jobId?: string
  error?: string
}

export interface AIAnalysisRequest {
  documentId: string
  type: 'summary' | 'qa' | 'extract' | 'translate'
  prompt?: string
  extractionType?: string
  targetLanguage?: string
}

export interface AIAnalysisResponse {
  success: boolean
  result?: string
  usage?: {
    tokensUsed: number
    cost: number
  }
  error?: string
}

export interface SearchRequest {
  query: string
  documentIds?: string[]
  limit?: number
}

export interface SearchResult {
  documentId: string
  fileName: string
  content: string
  score: number
  pageNumber: number
}

export interface UsageStats {
  documentsProcessed: number
  apiCallsMade: number
  storageUsed: number
  billingPeriodStart: string
  billingPeriodEnd: string
}

export interface ApiKey {
  id: string
  userId: string
  name: string
  key: string
  lastUsed: string | null
  createdAt: string
  isActive: boolean
}

export interface WebhookEvent {
  id: string
  type: string
  data: any
  createdAt: string
  processed: boolean
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  read: boolean
  createdAt: string
}

export interface BatchOperation {
  id: string
  userId: string
  type: 'summary' | 'extract' | 'translate'
  documentIds: string[]
  status: 'pending' | 'processing' | 'completed' | 'failed'
  results?: any[]
  createdAt: string
  completedAt?: string
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    message: string
    code: string
    details?: any
  }
  meta?: {
    page?: number
    limit?: number
    total?: number
  }
}

// Subscription types
export interface Subscription {
  id: string
  customerId: string
  priceId: string
  status: string
  currentPeriodStart: number
  currentPeriodEnd: number
  cancelAtPeriodEnd: boolean
}

// Analytics types
export interface AnalyticsData {
  totalDocuments: number
  totalUsers: number
  documentsProcessedToday: number
  apiCallsToday: number
  storageUsed: number
  revenueThisMonth: number
  popularFeatures: Array<{
    feature: string
    usage: number
  }>
}

// Rate limiting types
export interface RateLimit {
  limit: number
  remaining: number
  reset: number
}

// File upload types
export interface FileUploadOptions {
  maxSize: number
  allowedTypes: string[]
  generateThumbnail?: boolean
}

// Export additional utility types
export type UploadStatus = Document['upload_status']
export type PlanType = 'free' | 'pro' | 'enterprise'
export type NotificationType = Notification['type']
