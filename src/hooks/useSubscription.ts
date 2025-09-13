'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@clerk/nextjs'

interface Subscription {
  hasSubscription: boolean
  plan: 'free' | 'pro' | 'plus'
  status: string | null
  currentPeriodEnd?: string
  currentPeriodStart?: string
}

export function useSubscription() {
  const { isSignedIn, userId } = useAuth()
  const [subscription, setSubscription] = useState<Subscription>({
    hasSubscription: false,
    plan: 'free',
    status: null,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchSubscription() {
      if (!isSignedIn || !userId) {
        setSubscription({
          hasSubscription: false,
          plan: 'free',
          status: null,
        })
        setIsLoading(false)
        return
      }

      try {
        const response = await fetch('/api/stripe/subscription')
        if (!response.ok) {
          throw new Error('Failed to fetch subscription')
        }

        const data = await response.json()
        setSubscription(data)
      } catch (error) {
        console.error('Failed to fetch subscription:', error)
        // Fallback to free plan
        setSubscription({
          hasSubscription: false,
          plan: 'free',
          status: null,
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchSubscription()
  }, [isSignedIn, userId])

  const refreshSubscription = () => {
    if (isSignedIn && userId) {
      setIsLoading(true)
      fetch('/api/stripe/subscription')
        .then(response => response.json())
        .then(data => setSubscription(data))
        .catch(error => {
          console.error('Failed to refresh subscription:', error)
          setSubscription({
            hasSubscription: false,
            plan: 'free',
            status: null,
          })
        })
        .finally(() => setIsLoading(false))
    }
  }

  return {
    subscription,
    isLoading,
    refreshSubscription,
  }
}
