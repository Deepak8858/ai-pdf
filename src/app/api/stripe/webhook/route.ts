import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = (await headers()).get('stripe-signature')!

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err: any) {
      console.error('⚠️ Webhook signature verification failed:', err.message)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    const supabase = supabaseAdmin

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session
        
        // Get customer and subscription details
        if (session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          )

          const customerId = session.customer as string
          let userId = session.metadata?.userId

          // If userId isn't in session metadata, try to get it from subscription metadata
          if (!userId && subscription.metadata?.userId) {
            userId = subscription.metadata.userId
          }

          if (!userId) {
            console.error('No userId found in session or subscription metadata')
            break
          }

          console.log('Creating subscription for user:', userId, 'plan:', session.metadata?.plan)

          // Update user subscription in database
          const { error } = await supabase
            .from('user_subscriptions')
            .upsert({
              user_id: userId,
              stripe_customer_id: customerId,
              stripe_subscription_id: subscription.id,
              stripe_price_id: subscription.items.data[0].price.id,
              plan: session.metadata?.plan || 'pro',
              status: subscription.status,
              current_period_start: new Date((subscription as any).current_period_start * 1000),
              current_period_end: new Date((subscription as any).current_period_end * 1000),
              created_at: new Date(),
              updated_at: new Date(),
            }, { onConflict: 'user_id' })

          if (error) {
            console.error('Failed to update user subscription:', error)
          } else {
            console.log('✅ User subscription created/updated successfully for user:', userId)
          }
        }
        break

      case 'customer.subscription.updated':
        const updatedSubscription = event.data.object as Stripe.Subscription
        
        if (updatedSubscription.metadata?.userId) {
          const { error } = await supabase
            .from('user_subscriptions')
            .update({
              status: updatedSubscription.status,
              current_period_start: new Date((updatedSubscription as any).current_period_start * 1000),
              current_period_end: new Date((updatedSubscription as any).current_period_end * 1000),
              updated_at: new Date(),
            })
            .eq('stripe_subscription_id', updatedSubscription.id)

          if (error) {
            console.error('Failed to update subscription:', error)
          } else {
            console.log('✅ Subscription updated successfully')
          }
        }
        break

      case 'customer.subscription.deleted':
        const deletedSubscription = event.data.object as Stripe.Subscription
        
        const { error } = await supabase
          .from('user_subscriptions')
          .update({
            status: 'canceled',
            updated_at: new Date(),
          })
          .eq('stripe_subscription_id', deletedSubscription.id)

        if (error) {
          console.error('Failed to cancel subscription:', error)
        } else {
          console.log('✅ Subscription canceled successfully')
        }
        break

      case 'invoice.payment_succeeded':
        const invoice = event.data.object as Stripe.Invoice
        
        if ((invoice as any).subscription) {
          // Update subscription status to active
          const { error } = await supabase
            .from('user_subscriptions')
            .update({
              status: 'active',
              updated_at: new Date(),
            })
            .eq('stripe_subscription_id', (invoice as any).subscription as string)

          if (error) {
            console.error('Failed to update subscription after payment:', error)
          } else {
            console.log('✅ Subscription activated after payment')
          }
        }
        break

      case 'invoice.payment_failed':
        const failedInvoice = event.data.object as Stripe.Invoice
        
        if ((failedInvoice as any).subscription) {
          // Update subscription status to past_due
          const { error } = await supabase
            .from('user_subscriptions')
            .update({
              status: 'past_due',
              updated_at: new Date(),
            })
            .eq('stripe_subscription_id', (failedInvoice as any).subscription as string)

          if (error) {
            console.error('Failed to update subscription after failed payment:', error)
          } else {
            console.log('⚠️ Subscription marked as past_due after failed payment')
          }
        }
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    )
  }
}
