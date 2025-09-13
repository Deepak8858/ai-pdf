interface UserSubscription {
  userId: string
  plan: 'free' | 'pro' | 'plus'
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete' | null
  stripeCustomerId?: string
  stripeSubscriptionId?: string
  stripePriceId?: string
  currentPeriodEnd?: string
  cancelAtPeriodEnd?: boolean
  createdAt: string
  updatedAt: string
}

class MockSubscriptionStore {
  private subscriptions: Map<string, UserSubscription> = new Map()

  constructor() {
    // Load from localStorage if in browser
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('mockSubscriptions')
      if (stored) {
        try {
          const data = JSON.parse(stored)
          this.subscriptions = new Map(Object.entries(data))
        } catch (error) {
          console.error('Failed to load stored subscriptions:', error)
        }
      }
    }
  }

  private save() {
    if (typeof window !== 'undefined') {
      const data = Object.fromEntries(this.subscriptions.entries())
      localStorage.setItem('mockSubscriptions', JSON.stringify(data))
    }
  }

  getSubscription(userId: string): UserSubscription | null {
    return this.subscriptions.get(userId) || null
  }

  setSubscription(userId: string, subscription: Partial<UserSubscription>) {
    const existing = this.subscriptions.get(userId)
    const updated: UserSubscription = {
      userId,
      plan: 'free',
      status: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...existing,
      ...subscription,
      updatedAt: new Date().toISOString()
    }
    
    this.subscriptions.set(userId, updated)
    this.save()
    return updated
  }

  deleteSubscription(userId: string): boolean {
    const deleted = this.subscriptions.delete(userId)
    if (deleted) {
      this.save()
    }
    return deleted
  }

  getAllSubscriptions(): UserSubscription[] {
    return Array.from(this.subscriptions.values())
  }
}

export const mockSubscriptionStore = new MockSubscriptionStore()

// Helper functions for testing
export function createMockSubscription(userId: string, plan: 'free' | 'pro' | 'plus' = 'free') {
  return mockSubscriptionStore.setSubscription(userId, {
    plan,
    status: plan === 'free' ? null : 'active',
    currentPeriodEnd: plan !== 'free' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : undefined
  })
}

export function upgradeMockSubscription(userId: string, plan: 'pro' | 'plus') {
  return mockSubscriptionStore.setSubscription(userId, {
    plan,
    status: 'active',
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    stripeSubscriptionId: `sub_mock_${Date.now()}`,
    stripePriceId: plan === 'pro' ? 'price_mock_pro' : 'price_mock_plus'
  })
}
