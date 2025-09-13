import { supabaseAdmin } from './supabase'
import { auth } from '@clerk/nextjs/server'
import { createHash } from 'crypto'

export interface User {
  id: string
  email: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  stripe_price_id: string | null
  stripe_current_period_end: string | null
}

/**
 * Convert Clerk User ID to a valid UUID v5
 * This creates a deterministic UUID from the Clerk user ID
 */
export function clerkIdToUuid(clerkId: string): string {
  // Create a deterministic hash of the Clerk user ID
  const hash = createHash('md5').update(clerkId).digest('hex')
  
  // Format as UUID v4
  return [
    hash.substring(0, 8),
    hash.substring(8, 12),
    '4' + hash.substring(13, 16), // Version 4
    '8' + hash.substring(17, 20), // Variant bits
    hash.substring(20, 32)
  ].join('-')
}

/**
 * Get or create a user record in Supabase
 * This ensures that Clerk users have corresponding records in our database
 */
export async function getOrCreateUser(): Promise<User> {
  const { userId } = await auth()
  
  if (!userId) {
    throw new Error('User not authenticated')
  }

  // Use Clerk user ID directly as TEXT in database
  const dbUserId = userId

  // Use admin client to bypass RLS issues
  const supabase = supabaseAdmin

  // Try to get existing user
  let { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', dbUserId)
    .single()

  // If user doesn't exist, create them
  if (!user && error?.code === 'PGRST116') { // Not found error
    const { data: newUser, error: createError } = await supabase
      .from('users')
      .insert({
        id: dbUserId,
        email: null, // Will be populated from Clerk if needed
      })
      .select()
      .single()

    if (createError) {
      console.error('Failed to create user record:', createError)
      throw new Error('Failed to create user record')
    }

    user = newUser
  } else if (error) {
    console.error('Database error when fetching user:', error)
    throw new Error('Database error')
  }

  return user as User
}

/**
 * Update user email from Clerk data
 */
export async function updateUserFromClerk(clerkUser: any): Promise<User> {
  const { userId } = await auth()
  
  if (!userId) {
    throw new Error('User not authenticated')
  }

  // Use Clerk user ID directly as TEXT in database
  const dbUserId = userId

  // Use admin client to bypass RLS issues
  const supabase = supabaseAdmin

  const { data: user, error } = await supabase
    .from('users')
    .update({
      email: clerkUser.emailAddresses?.[0]?.emailAddress || null,
    })
    .eq('id', dbUserId)
    .select()
    .single()

  if (error) {
    console.error('Failed to update user:', error)
    throw new Error('Failed to update user')
  }

  return user as User
}

/**
 * Get user's monthly document count
 */
export async function getUserDocumentCount(startOfMonth: Date): Promise<number> {
  const { userId } = await auth()
  
  if (!userId) {
    throw new Error('User not authenticated')
  }

  // Use Clerk user ID directly as TEXT in database
  const dbUserId = userId

  // Use admin client to bypass RLS issues
  const supabase = supabaseAdmin

  const { count, error } = await supabase
    .from('documents')
    .select('*', { count: 'exact' })
    .eq('user_id', dbUserId)
    .gte('created_at', startOfMonth.toISOString())

  if (error) {
    console.error('Failed to count documents:', error)
    throw new Error('Failed to count documents')
  }

  return count || 0
}

/**
 * Get user's plan limits
 */
export function getUserPlanLimits(user: User): { maxDocuments: number; maxFileSize: number } {
  // Default free plan limits
  let maxDocuments = 5
  let maxFileSize = 10 * 1024 * 1024 // 10MB

  // Check if user has a paid subscription
  if (user.stripe_subscription_id && user.stripe_current_period_end) {
    const currentPeriodEnd = new Date(user.stripe_current_period_end)
    const isActive = currentPeriodEnd > new Date()

    if (isActive) {
      // Pro plan limits (adjust based on your pricing tiers)
      maxDocuments = 100
      maxFileSize = 50 * 1024 * 1024 // 50MB
    }
  }

  return { maxDocuments, maxFileSize }
}
