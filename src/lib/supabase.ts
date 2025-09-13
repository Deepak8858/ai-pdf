import { createClient } from '@supabase/supabase-js'
import { auth } from '@clerk/nextjs/server'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-key'

// Legacy client-side Supabase client (for non-authenticated requests)
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Server-side Supabase client with service role key (for admin operations)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

// Server-side Supabase client with Clerk authentication
export async function createServerSupabaseClient() {
  const { getToken } = await auth()
  const token = await getToken()
  
  return createClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    }
  )
}

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          stripe_price_id: string | null
          stripe_current_period_end: string | null
        }
        Insert: {
          id: string
          email?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          stripe_price_id?: string | null
          stripe_current_period_end?: string | null
        }
        Update: {
          id?: string
          email?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          stripe_price_id?: string | null
          stripe_current_period_end?: string | null
        }
      }
      documents: {
        Row: {
          id: string
          user_id: string
          file_name: string
          file_key: string
          upload_status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED'
          page_count: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          file_name: string
          file_key: string
          upload_status?: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED'
          page_count: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          file_name?: string
          file_key?: string
          upload_status?: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED'
          page_count?: number
          created_at?: string
        }
      }
    }
  }
}
