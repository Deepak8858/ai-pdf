import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
  typescript: true,
})

export const plans = {
  free: {
    name: 'Free',
    description: 'Perfect for getting started',
    price: 0,
    priceId: '',
    features: [
      'Up to 5 PDF uploads per month',
      'Basic AI analysis',
      'Text extraction',
      'Community support'
    ],
    limits: {
      documents: 5,
      fileSize: 10 * 1024 * 1024, // 10MB
      apiCalls: 100,
    }
  },
  pro: {
    name: 'Pro',
    description: 'For professionals and small teams',
    price: 19,
    priceId: process.env.STRIPE_PRO_PRICE_ID || '',
    features: [
      'Up to 100 PDF uploads per month',
      'Advanced AI analysis',
      'OCR for scanned documents',
      'API access',
      'Priority support',
      'Batch processing'
    ],
    limits: {
      documents: 100,
      fileSize: 50 * 1024 * 1024, // 50MB
      apiCalls: 1000,
    }
  },
  enterprise: {
    name: 'Enterprise',
    description: 'For large organizations',
    price: 99,
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || '',
    features: [
      'Unlimited PDF uploads',
      'Advanced AI tools',
      'Custom integrations',
      'Dedicated support',
      'SOC 2 compliance',
      'Advanced analytics',
      'White-label options'
    ],
    limits: {
      documents: -1, // unlimited
      fileSize: 200 * 1024 * 1024, // 200MB
      apiCalls: -1, // unlimited
    }
  }
}

export async function createCustomer(email: string, name?: string) {
  return await stripe.customers.create({
    email,
    name,
  })
}

export async function createSubscription(customerId: string, priceId: string) {
  return await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    expand: ['latest_invoice.payment_intent'],
  })
}

export async function createBillingPortalSession(customerId: string, returnUrl: string) {
  return await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  })
}
