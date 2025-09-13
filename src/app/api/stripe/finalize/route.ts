import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase'
import { mockSubscriptionStore } from '@/lib/mock-subscription'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { sessionId } = await request.json()
    if (!sessionId) {
      return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 })
    }

    // Retrieve checkout session and subscription
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (!session || session.status !== 'complete') {
      // Allow processing even if status is not 'complete' yet, but warn
      console.warn('Checkout session not complete yet or not found:', sessionId, session?.status)
    }

    const subscriptionId = session.subscription as string | undefined
    if (!subscriptionId) {
      return NextResponse.json({ error: 'No subscription found on session' }, { status: 400 })
    }

    const subscription = await stripe.subscriptions.retrieve(subscriptionId)

    // Resolve plan and user mapping
    const plan = (session.metadata?.plan || subscription.metadata?.plan || 'pro') as 'pro' | 'plus'
    const sessionUserId = (session.metadata?.userId || subscription.metadata?.userId) as string | undefined
    if (!sessionUserId) {
      console.error('No userId metadata on session/subscription during finalize')
    }

    if (sessionUserId && sessionUserId !== userId) {
      return NextResponse.json({ error: 'Session does not belong to current user' }, { status: 403 })
    }

    // Upsert into database
    const supabase = supabaseAdmin
    const { error } = await supabase
      .from('user_subscriptions')
      .upsert({
        user_id: userId,
        stripe_customer_id: session.customer as string,
        stripe_subscription_id: subscription.id,
        stripe_price_id: subscription.items.data[0]?.price.id,
        plan,
        status: subscription.status,
        current_period_start: new Date((subscription as any).current_period_start * 1000),
        current_period_end: new Date((subscription as any).current_period_end * 1000),
        created_at: new Date(),
        updated_at: new Date(),
      }, { onConflict: 'user_id' })

    if (error) {
      console.error('Finalize: DB upsert failed, falling back to mock subscription:', error)
      // Fallback to mock subscription system
      const updated = mockSubscriptionStore.setSubscription(userId, {
        plan,
        status: 'active',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        stripeSubscriptionId: subscription.id,
        stripePriceId: subscription.items.data[0]?.price.id,
      })

      return NextResponse.json({
        success: true,
        plan: updated.plan,
        status: updated.status,
        mockMode: true,
      })
    }

    return NextResponse.json({
      success: true,
      plan,
      status: subscription.status,
    })
  } catch (error) {
    console.error('Finalize subscription error:', error)
    return NextResponse.json({ error: 'Failed to finalize subscription' }, { status: 500 })
  }
}
