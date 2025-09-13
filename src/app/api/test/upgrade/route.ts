import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { upgradeMockSubscription } from '@/lib/mock-subscription'

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { plan } = await request.json()

    if (!plan || !['pro', 'plus'].includes(plan)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }

    console.log(`Upgrading user ${userId} to ${plan} plan (mock mode)`)

    // Upgrade the subscription in mock system
    const updatedSubscription = upgradeMockSubscription(userId, plan)

    return NextResponse.json({
      success: true,
      subscription: updatedSubscription,
      message: `Successfully upgraded to ${plan} plan (mock mode)`
    })
  } catch (error) {
    console.error('Mock upgrade error:', error)
    return NextResponse.json(
      { error: 'Failed to upgrade subscription' },
      { status: 500 }
    )
  }
}
