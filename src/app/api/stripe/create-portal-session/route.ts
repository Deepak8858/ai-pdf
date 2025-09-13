import { NextRequest, NextResponse } from 'next/server'
import { auth, clerkClient } from '@clerk/nextjs/server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user details from Clerk
    const clerk = await clerkClient()
    const user = await clerk.users.getUser(userId)
    const userEmail = user.emailAddresses[0]?.emailAddress

    if (!userEmail) {
      return NextResponse.json({ 
        error: 'No email address found for user' 
      }, { status: 400 })
    }

    // Try to find Stripe customer by Clerk user ID first
    // Try to find Stripe customer by Clerk user ID first
    let customers = await stripe.customers.search({
      query: `metadata['clerk_user_id']:'${userId}'`,
      limit: 1,
    })
    // If not found by metadata, try by email
    // If not found by metadata, try by email
    if (customers.data.length === 0) {
      customers = await stripe.customers.search({
        query: `email:'${userEmail}'`,
        limit: 1,
      })
    }
    let customerId: string

    if (customers.data.length > 0) {
      customerId = customers.data[0].id
      
      // Update customer metadata if it's missing
      const customer = customers.data[0]
      if (!customer.metadata?.clerk_user_id) {
        await stripe.customers.update(customerId, {
          metadata: { clerk_user_id: userId }
        })
      }
    } else {
      // Create a new customer if none exists
      const newCustomer = await stripe.customers.create({
        email: userEmail,
        name: user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}` 
          : userEmail,
        metadata: {
          clerk_user_id: userId,
        },
      })
      customerId = newCustomer.id
    }

    // Create a portal session
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
    })

    return NextResponse.json({ url: portalSession.url })
  } catch (error) {
    console.error('Error creating portal session:', error)
    return NextResponse.json(
      { error: 'Failed to create billing portal session' },
      { status: 500 }
    )
  }
}
