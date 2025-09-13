'use client'

import { ReactNode } from 'react'
import { useSubscription } from '@/hooks/useSubscription'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Crown, Lock } from 'lucide-react'
import Link from 'next/link'

interface SubscriptionGuardProps {
  children: ReactNode
  requiredPlan: 'pro' | 'plus'
  feature: string
  description?: string
  fallbackComponent?: ReactNode
}

const planHierarchy = {
  free: 0,
  pro: 1,
  plus: 2,
}

export function SubscriptionGuard({
  children,
  requiredPlan,
  feature,
  description,
  fallbackComponent,
}: SubscriptionGuardProps) {
  const { subscription, isLoading } = useSubscription()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const userPlanLevel = planHierarchy[subscription.plan]
  const requiredPlanLevel = planHierarchy[requiredPlan]

  // Check if user has access
  if (subscription.hasSubscription && userPlanLevel >= requiredPlanLevel) {
    return <>{children}</>
  }

  // Show fallback component if provided
  if (fallbackComponent) {
    return <>{fallbackComponent}</>
  }

  // Default upgrade prompt
  return (
    <Card className="border-2 border-dashed border-gray-300 bg-gray-50">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-full p-3">
            <Crown className="h-8 w-8 text-white" />
          </div>
        </div>
        <CardTitle className="flex items-center justify-center gap-2">
          <Lock className="h-5 w-5 text-gray-500" />
          {feature} - {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)} Feature
        </CardTitle>
        <CardDescription className="text-center max-w-md mx-auto">
          {description || 
            `Unlock ${feature.toLowerCase()} and other premium features with a ${requiredPlan} subscription.`
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="text-center">
        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4 border">
            <h4 className="font-semibold text-gray-900 mb-2">
              {requiredPlan === 'pro' ? 'Pro Plan Features:' : 'Plus Plan Features:'}
            </h4>
            <ul className="text-sm text-gray-600 space-y-1">
              {requiredPlan === 'pro' ? (
                <>
                  <li>• Upload up to 50 PDFs per month</li>
                  <li>• Advanced AI analysis</li>
                  <li>• Document translation</li>
                  <li>• Data extraction</li>
                  <li>• Priority support</li>
                </>
              ) : (
                <>
                  <li>• Unlimited PDF uploads</li>
                  <li>• Advanced AI models</li>
                  <li>• Batch processing</li>
                  <li>• API access</li>
                  <li>• Team collaboration</li>
                  <li>• Advanced analytics</li>
                </>
              )}
            </ul>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild>
              <Link href="/pricing">
                Upgrade to {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)}
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/pricing">
                View All Plans
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
