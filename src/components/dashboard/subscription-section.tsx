'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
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
  BarChart3,
  TrendingUp,
  FileText,
  Brain,
  Upload,
  Shield
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

interface SubscriptionDetails {
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete' | null
  plan: 'free' | 'pro' | 'plus'
  currentPeriodEnd?: string
  cancelAtPeriodEnd?: boolean
  priceId?: string
  mockMode?: boolean
}

interface UsageStats {
  documentsProcessed: number
  documentsLimit: number
  aiQueriesUsed: number
  aiQueriesLimit: number
  storageUsed: number
  storageLimit: number
}

export function SubscriptionSection() {
  const { isSignedIn, isLoaded } = useAuth()
  const [subscription, setSubscription] = useState<SubscriptionDetails | null>(null)
  const [usage, setUsage] = useState<UsageStats>({
    documentsProcessed: 12,
    documentsLimit: 50,
    aiQueriesUsed: 156,
    aiQueriesLimit: 500,
    storageUsed: 2.4,
    storageLimit: 10
  })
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
      
      if (data.success) {
        setSubscription(data.subscription)
      } else {
        // Default to free plan if no subscription
        setSubscription({
          status: null,
          plan: 'free'
        })
      }
    } catch (error) {
      console.error('Error fetching subscription:', error)
      setSubscription({
        status: null,
        plan: 'free'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchSubscriptionStatus()
    setRefreshing(false)
    toast.success('Subscription status refreshed')
  }

  const handleManageBilling = async () => {
    if (!subscription || subscription.plan === 'free') {
      return
    }

    setManagingBilling(true)
    try {
      const response = await fetch('/api/stripe/customer-portal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()
      
      if (data.success && data.url) {
        window.location.href = data.url
      } else {
        toast.error('Failed to access billing portal')
      }
    } catch (error) {
      console.error('Error accessing customer portal:', error)
      toast.error('Failed to access billing portal')
    } finally {
      setManagingBilling(false)
    }
  }

  if (!isLoaded || loading) {
    return (
      <Card className="h-fit">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!isSignedIn || !subscription) {
    return null
  }

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'pro':
        return 'text-primary'
      case 'plus':
        return 'text-chart-2'
      default:
        return 'text-muted-foreground'
    }
  }

  const getPlanIcon = (plan: string) => {
    switch (plan) {
      case 'pro':
        return <Zap className="h-4 w-4" />
      case 'plus':
        return <Crown className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getUsageColor = (used: number, limit: number) => {
    const percentage = (used / limit) * 100
    if (percentage >= 90) return 'text-destructive'
    if (percentage >= 75) return 'text-chart-3'
    return 'text-secondary'
  }

  return (
    <Card className="h-fit">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Subscription</CardTitle>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Current Plan */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={getPlanColor(subscription.plan)}>
                {getPlanIcon(subscription.plan)}
              </div>
              <span className="font-semibold capitalize">{subscription.plan} Plan</span>
            </div>
            {subscription.status && (
              <Badge 
                variant={subscription.status === 'active' ? 'default' : 'secondary'}
                className="capitalize"
              >
                {subscription.status}
              </Badge>
            )}
          </div>

          {subscription.plan === 'free' ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Upgrade to unlock more features and higher limits
              </p>
              <Link href="/pricing">
                <Button className="w-full" size="sm">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Upgrade Plan
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {subscription.currentPeriodEnd && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {subscription.cancelAtPeriodEnd ? 'Expires' : 'Renews'} on {formatDate(subscription.currentPeriodEnd)}
                  </span>
                </div>
              )}
              
              {subscription.cancelAtPeriodEnd && (
                <div className="flex items-center gap-2 text-sm text-chart-3">
                  <AlertCircle className="h-4 w-4" />
                  <span>Subscription will cancel at period end</span>
                </div>
              )}

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={handleManageBilling}
                  disabled={managingBilling}
                >
                  {managingBilling ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CreditCard className="h-4 w-4 mr-2" />
                  )}
                  Manage Billing
                </Button>
                <Link href="/pricing" className="flex-1">
                  <Button variant="ghost" size="sm" className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Change Plan
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Usage Statistics */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm">Current Usage</h4>
          
          {/* Documents Processed */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span>Documents Processed</span>
              </div>
              <span className={getUsageColor(usage.documentsProcessed, usage.documentsLimit)}>
                {usage.documentsProcessed} / {usage.documentsLimit}
              </span>
            </div>
            <Progress 
              value={(usage.documentsProcessed / usage.documentsLimit) * 100} 
              className="h-2"
            />
          </div>

          {/* AI Queries */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-muted-foreground" />
                <span>AI Queries</span>
              </div>
              <span className={getUsageColor(usage.aiQueriesUsed, usage.aiQueriesLimit)}>
                {usage.aiQueriesUsed} / {usage.aiQueriesLimit}
              </span>
            </div>
            <Progress 
              value={(usage.aiQueriesUsed / usage.aiQueriesLimit) * 100} 
              className="h-2"
            />
          </div>

          {/* Storage Used */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-muted-foreground" />
                <span>Storage Used</span>
              </div>
              <span className={getUsageColor(usage.storageUsed, usage.storageLimit)}>
                {usage.storageUsed}GB / {usage.storageLimit}GB
              </span>
            </div>
            <Progress 
              value={(usage.storageUsed / usage.storageLimit) * 100} 
              className="h-2"
            />
          </div>
        </div>

        {subscription.plan === 'free' && (
          <>
            <Separator />
            
            {/* Upgrade Benefits */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Upgrade Benefits</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-secondary" />
                  <span>Unlimited document processing</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-secondary" />
                  <span>Advanced AI analysis</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-secondary" />
                  <span>Priority support</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-secondary" />
                  <span>API access</span>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
