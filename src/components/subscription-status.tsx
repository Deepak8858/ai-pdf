'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  Crown, 
  Zap, 
  Calendar, 
  CreditCard, 
  ExternalLink,
  CheckCircle,
  AlertCircle,
  Loader2,
  Sparkles,
  RefreshCw,
  BarChart3
} from 'lucide-react'
import { toast } from 'sonner'

interface SubscriptionDetails {
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete' | null
  plan: 'free' | 'pro' | 'plus'
  currentPeriodEnd?: string
  cancelAtPeriodEnd?: boolean
  priceId?: string
  mockMode?: boolean
}

export function SubscriptionStatus() {
  const { isSignedIn, isLoaded } = useAuth()
  const [subscription, setSubscription] = useState<SubscriptionDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [managingBilling, setManagingBilling] = useState(false)

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      fetchSubscriptionStatus()
    } else if (isLoaded && !isSignedIn) {
      setLoading(false)
    }
  }, [isLoaded, isSignedIn])

  const fetchSubscriptionStatus = async () => {
    try {
      const response = await fetch('/api/stripe/subscription')
      const data = await response.json()
      
      if (response.ok) {
        console.log('Subscription data received:', data)
        setSubscription(data)
      } else {
        console.error('Failed to fetch subscription:', data.error)
        setSubscription({ status: null, plan: 'free' })
      }
    } catch (error) {
      console.error('Error fetching subscription:', error)
      setSubscription({ status: null, plan: 'free' })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchSubscriptionStatus()
    toast.success('Subscription status refreshed')
  }

  const handleTestUpgrade = async (plan: 'pro' | 'plus') => {
    try {
      const response = await fetch('/api/test/upgrade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ plan }),
      })

      const data = await response.json()

      if (response.ok) {
        toast.success(`Successfully upgraded to ${plan} plan (test mode)`)
        await fetchSubscriptionStatus()
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Test upgrade failed:', error)
      toast.error('Failed to upgrade. Please try again.')
    }
  }

  const handleManageBilling = async () => {
    setManagingBilling(true)
    try {
      const response = await fetch('/api/stripe/create-portal-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const { url, error } = await response.json()

      if (error) {
        throw new Error(error)
      }

      window.location.href = url
    } catch (error) {
      console.error('Failed to create portal session:', error)
      toast.error('Failed to open billing portal. Please try again.')
    } finally {
      setManagingBilling(false)
    }
  }

  if (!isLoaded || loading) {
    return (
      <Card className="w-full">
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    )
  }

  if (!isSignedIn) {
    return (
      <Card className="w-full border-warning bg-warning/10">
        <CardContent className="flex items-center gap-3 p-6">
          <AlertCircle className="h-5 w-5 text-warning-foreground" />
          <p className="text-warning-foreground">Please sign in to view your subscription status.</p>
        </CardContent>
      </Card>
    )
  }

  const planDetails = {
    free: {
      name: 'Free Plan',
      icon: Calendar,
      color: 'text-muted-foreground',
      bgColor: 'bg-muted',
      description: 'Basic features with limited usage'
    },
    pro: {
      name: 'Pro Plan',
      icon: Crown,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      description: 'Professional features for individuals'
    },
    plus: {
      name: 'Plus Plan',
      icon: Zap,
      color: 'text-secondary-foreground',
      bgColor: 'bg-secondary',
      description: 'Advanced features for teams'
    }
  }

  const statusDetails = {
    active: { label: 'Active', color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400', icon: CheckCircle },
    canceled: { label: 'Canceled', color: 'bg-destructive/10 text-destructive', icon: AlertCircle },
    past_due: { label: 'Past Due', color: 'bg-warning/10 text-warning-foreground', icon: AlertCircle },
    trialing: { label: 'Trial', color: 'bg-primary/10 text-primary', icon: Sparkles },
    incomplete: { label: 'Incomplete', color: 'bg-muted text-muted-foreground', icon: AlertCircle }
  }

  const currentPlan = planDetails[subscription?.plan || 'free']
  const currentStatus = subscription?.status ? statusDetails[subscription.status] : null

  return (
    <Card className="w-full shadow-lg border-0 bg-gradient-to-br from-white to-purple-50/30">
      <CardHeader className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-t-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Subscription Status</CardTitle>
              <CardDescription className="text-muted-foreground">
                Manage your subscription and billing
              </CardDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-white hover:bg-white/20 backdrop-blur-sm"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Mock Mode Indicator */}
        {subscription?.mockMode && (
          <div className="bg-warning/10 border border-warning rounded-lg p-4">
            <div className="flex items-center gap-3 text-warning-foreground">
              <div className="p-1 bg-warning/20 rounded">
                <AlertCircle className="h-4 w-4" />
              </div>
              <span className="font-medium">Test Mode Active</span>
            </div>
            <p className="text-sm text-warning-foreground/80 mt-2 ml-8">
              Database table not found. Using mock subscription system for testing.
            </p>
          </div>
        )}

        {/* Current Plan */}
        <div className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-indigo-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-lg ${currentPlan.bgColor} shadow-sm`}>
              <currentPlan.icon className={`h-6 w-6 ${currentPlan.color}`} />
            </div>
            <div>
              <h3 className="font-semibold text-lg text-slate-900">{currentPlan.name}</h3>
              <p className="text-sm text-slate-600">{currentPlan.description}</p>
            </div>
          </div>
          {currentStatus && (
            <Badge className={`${currentStatus.color} border-0 shadow-sm`}>
              <currentStatus.icon className="h-3 w-3 mr-1" />
              {currentStatus.label}
            </Badge>
          )}
        </div>

        <Separator />

        {/* Subscription Details */}
        {subscription?.status && subscription?.currentPeriodEnd && (
          <div className="space-y-4">
            <h4 className="font-semibold text-slate-900 flex items-center gap-2">
              <div className="p-1 bg-indigo-100 rounded">
                <Calendar className="h-4 w-4 text-indigo-600" />
              </div>
              Billing Information
            </h4>
            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg p-4 border border-purple-200">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-600 font-medium">Next billing date:</span>
                <span className="font-semibold text-slate-900">
                  {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                </span>
              </div>
              {subscription.cancelAtPeriodEnd && (
                <div className="flex items-center gap-3 text-sm text-amber-700 bg-gradient-to-r from-amber-50 to-orange-50 p-3 rounded-lg mt-3 border border-amber-200">
                  <div className="p-1 bg-amber-100 rounded">
                    <AlertCircle className="h-4 w-4" />
                  </div>
                  <span>Subscription will cancel at the end of the current period</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Usage Stats */}
        <div className="space-y-4">
          <h4 className="font-semibold text-slate-900 flex items-center gap-2">
            <div className="p-1 bg-indigo-100 rounded">
              <BarChart3 className="h-4 w-4 text-indigo-600" />
            </div>
            Current Usage
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-lg p-4 text-center border border-indigo-200">
              <div className="text-2xl font-bold text-indigo-600">5</div>
              <div className="text-sm text-indigo-800">Documents this month</div>
            </div>
            <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-lg p-4 text-center border border-emerald-200">
              <div className="text-2xl font-bold text-emerald-600">12</div>
              <div className="text-sm text-emerald-800">AI queries used</div>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-lg p-4 text-center border border-purple-200">
              <div className="text-2xl font-bold text-purple-600">3</div>
              <div className="text-sm text-purple-800">Summaries generated</div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          {subscription?.plan === 'free' ? (
            <>
              <Button
                asChild
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white border-0 shadow-lg transition-all duration-200"
              >
                <a href="/pricing">
                  <Crown className="mr-2 h-4 w-4" />
                  Upgrade Plan
                </a>
              </Button>
              
              {/* Test Upgrade Buttons in Mock Mode */}
              {subscription?.mockMode && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleTestUpgrade('pro')}
                    variant="outline"
                    size="sm"
                    className="text-indigo-600 border-indigo-300 hover:bg-indigo-50 hover:border-indigo-400 transition-all duration-200"
                  >
                    Test Pro
                  </Button>
                  <Button
                    onClick={() => handleTestUpgrade('plus')}
                    variant="outline"
                    size="sm"
                    className="text-purple-600 border-purple-300 hover:bg-purple-50 hover:border-purple-400 transition-all duration-200"
                  >
                    Test Plus
                  </Button>
                </div>
              )}
            </>
          ) : (
            <Button
              onClick={handleManageBilling}
              disabled={managingBilling}
              className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white border-0 shadow-lg transition-all duration-200"
            >
              {managingBilling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Opening...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Manage Billing
                </>
              )}
            </Button>
          )}
          
          <Button
            asChild
            variant="outline"
            className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-all duration-200"
          >
            <a href="/pricing">
              <ExternalLink className="mr-2 h-4 w-4" />
              View All Plans
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
