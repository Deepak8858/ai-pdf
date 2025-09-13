import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { mockSubscriptionStore } from '@/lib/mock-subscription'
import { clerkIdToUuid } from '@/lib/user-management'

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Use admin client to bypass RLS issues
    const supabase = supabaseAdmin

    // Try to get user subscription from database first
    const { data: subscription, error } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('user_id', clerkIdToUuid(userId))
      .maybeSingle()

    if (error) {
      // Treat "no rows" as free, avoid noise
      if ((error as any).code === 'PGRST116') {
        return NextResponse.json({ status: null, plan: 'free' })
      }

      // Schema/table issues -> fallback to mock
      if ((error as any).code === 'PGRST205' ||
          (error as any).code === '22P02' ||
          (error as any).message?.includes('table') ||
          (error as any).message?.includes('uuid') ||
          (error as any).message?.includes("'plan' column")
      ) {
        const mockSubscription = mockSubscriptionStore.getSubscription(userId)
        if (!mockSubscription) {
          const newMockSubscription = mockSubscriptionStore.setSubscription(userId, {
            plan: 'free',
            status: null,
          })
          return NextResponse.json({
            status: newMockSubscription.status,
            plan: newMockSubscription.plan,
            currentPeriodEnd: newMockSubscription.currentPeriodEnd,
            cancelAtPeriodEnd: newMockSubscription.cancelAtPeriodEnd || false,
            priceId: newMockSubscription.stripePriceId,
            mockMode: true,
          })
        }
        return NextResponse.json({
          status: mockSubscription.status,
          plan: mockSubscription.plan,
          currentPeriodEnd: mockSubscription.currentPeriodEnd,
          cancelAtPeriodEnd: mockSubscription.cancelAtPeriodEnd || false,
          priceId: mockSubscription.stripePriceId,
          mockMode: true,
        })
      }

      return NextResponse.json({ status: null, plan: 'free' })
    }

    if (!subscription) {
      return NextResponse.json({ 
        status: null,
        plan: 'free'
      })
    }

    return NextResponse.json({
      status: subscription.status,
      plan: subscription.plan,
      currentPeriodEnd: subscription.current_period_end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end || false,
      priceId: subscription.stripe_price_id
    })
  } catch (error) {
    console.error('Subscription check error:', error)
    return NextResponse.json(
      { error: 'Failed to check subscription status' },
      { status: 500 }
    )
  }
}
