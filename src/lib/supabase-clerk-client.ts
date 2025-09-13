'use client'

import { createClient } from '@supabase/supabase-js'
import { useAuth } from '@clerk/nextjs'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Client-side Supabase client with Clerk authentication
export function createClerkSupabaseClient() {
  const { getToken } = useAuth()
  
  return createClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: {
        headers: async () => {
          const token = await getToken()
          return token ? { Authorization: `Bearer ${token}` } : {}
        },
      },
    }
  )
}

// Hook to get Clerk-authenticated Supabase client
export function useSupabaseClient() {
  return createClerkSupabaseClient()
}
