'use client'

import { useState } from 'react'
import { useAuth } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { SkiperCard } from '@/components/ui/skiper-card'
import { MinimalCard } from '@/components/ui/minimal-card'
import { AnimatedNumberRandom } from '@/components/ui/animated-number-random'
import { BlurVignette } from '@/components/ui/blur-vignette'
import { BadgeButton } from '@/components/ui/badge-button'
import ThemeToggleButton from '@/components/ui/theme-toggle-button'
import FlipLink from '@/components/ui/text-effect-flipper'
import { Badge } from '@/components/ui/badge'
import { Check, Crown, Zap, Star, Sparkles, ArrowRight, Loader2, FileText, Shield, Globe, Users, Rocket, Target } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

const plans = [
  {
    name: 'Starter',
    price: '$0',
    period: '/forever',
    description: 'Perfect for exploring possibilities',
    features: [
      '10 PDF uploads per month',
      'Basic AI analysis & chat',
      'Document summaries',
      'Text extraction & OCR',
      'Email support',
      'Export in multiple formats',
      '2 GB secure storage'
    ],
    buttonText: 'Start Free',
    buttonVariant: 'outline' as const,
    disabled: false,
    priceId: null,
    bgClass: 'bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900/50 dark:to-gray-800/50',
    borderColor: 'border-gray-200 dark:border-gray-700',
    icon: Target
  },
  {
    name: 'Professional',
    price: '$29',
    period: '/month',
    description: 'For teams that demand excellence',
    features: [
      '500 PDF uploads per month',
      'Advanced AI analysis & insights',
      'Real-time collaboration tools',
      'Custom integrations & API access',
      'Priority support & dedicated success manager',
      'Advanced analytics dashboard',
      'White-label options available',
      '50 GB secure storage',
      'Advanced security controls'
    ],
    buttonText: 'Start Free Trial',
    buttonVariant: 'default' as const,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
    popular: true,
    bgClass: 'bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950/20 dark:to-indigo-950/20',
    borderColor: 'border-blue-300 dark:border-blue-600',
    icon: Rocket
  },
  {
    name: 'Enterprise',
    price: '$149',
    period: '/month',
    description: 'For organizations at scale',
    features: [
      'Unlimited PDF uploads & processing',
      'Custom AI models & training',
      'Dedicated cloud infrastructure',
      'Advanced security & compliance',
      'SOC 2 Type II certified',
      '24/7 dedicated support team',
      'Custom SLA agreements',
      'Advanced user management',
      'Unlimited secure storage',
      'White-label & custom branding',
      'On-premise deployment options'
    ],
    buttonText: 'Contact Sales',
    buttonVariant: 'outline' as const,
    priceId: process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID,
    bgClass: 'bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-950/20 dark:to-pink-950/20',
    borderColor: 'border-purple-300 dark:border-purple-600',
    icon: Crown
  }
]

// Feature comparisons for detailed view
const featureComparisons = [
  {
    category: 'Upload Limits',
    features: [
      { name: 'Monthly uploads', starter: '10', professional: '500', enterprise: 'Unlimited' },
      { name: 'File size limit', starter: '25MB', professional: '100MB', enterprise: 'No limit' },
      { name: 'Batch processing', starter: '❌', professional: '✅', enterprise: '✅ Advanced' }
    ]
  },
  {
    category: 'AI Features',
    features: [
      { name: 'Basic AI chat', starter: '✅', professional: '✅', enterprise: '✅' },
      { name: 'Advanced analysis', starter: '❌', professional: '✅', enterprise: '✅ Custom' },
      { name: 'Custom models', starter: '❌', professional: '❌', enterprise: '✅' }
    ]
  },
  {
    category: 'Security & Compliance',
    features: [
      { name: 'Data encryption', starter: '✅', professional: '✅', enterprise: '✅ Advanced' },
      { name: 'SOC 2 compliance', starter: '❌', professional: '❌', enterprise: '✅' },
      { name: 'On-premise option', starter: '❌', professional: '❌', enterprise: '✅' }
    ]
  }
]

export default function PricingPage() {
  const { isSignedIn } = useAuth()
  const [isLoading, setIsLoading] = useState<string | null>(null)

  const handleUpgrade = async (priceId: string, planName: string) => {
    if (!isSignedIn) {
      toast.error('Please sign in to upgrade your plan')
      window.location.href = '/auth/sign-in'
      return
    }

    if (!priceId) {
      toast.error('Invalid price configuration')
      return
    }

    setIsLoading(priceId)

    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId: priceId,
          plan: planName.toLowerCase(),
        }),
      })

      const { url, error } = await response.json()

      if (error) {
        throw new Error(error)
      }

      // Redirect to Stripe checkout
      window.location.href = url
    } catch (error) {
      console.error('Failed to create checkout session:', error)
      toast.error('Failed to start checkout process. Please try again.')
    } finally {
      setIsLoading(null)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <Link href="/" className="flex items-center">
              <div className="relative">
                <FileText className="h-8 w-8 text-primary mr-2" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                AI PDF
              </span>
            </Link>
            <div className="flex items-center space-x-2">
              <ThemeToggleButton variant="circle-blur" showLabel={false} />
              <Link href="/auth/sign-in" aria-label="Sign in">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link href="/auth/sign-up" aria-label="Create account">
                <Button size="sm" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <BlurVignette
          radius="24px"
          inset="60px"
          transitionLength="100px"
          blur="2px"
          className="absolute inset-0"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Sparkles className="h-8 w-8 text-blue-500 dark:text-blue-400" />
                <FlipLink href="https://x.com/yourhandle">
                  Pricing Plans
                </FlipLink>
                <Star className="h-8 w-8 text-purple-500 dark:text-purple-400" />
              </div>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
                Choose the perfect plan to unlock AI-powered document intelligence. Scale with confidence from startup to enterprise.
              </p>
            </div>
            
            <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                <span>14-day free trial</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                <span>Cancel anytime</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                <span>No setup fees</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {plans.map((plan, index) => {
              const Icon = plan.icon
              return (
                <div 
                  key={index}
                  className={`relative rounded-2xl border-2 p-8 ${plan.borderColor} ${plan.bgClass} ${
                    plan.popular ? 'scale-105 shadow-xl ring-4 ring-blue-500/20' : 'shadow-lg'
                  } transition-all duration-300 hover:shadow-xl hover:scale-[1.02]`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-full text-sm font-semibold shadow-lg flex items-center gap-2">
                        <Rocket className="h-4 w-4" />
                        Most Popular
                      </div>
                    </div>
                  )}
                  
                  <div className="text-center mb-8 space-y-4">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/20 dark:to-purple-900/20 mb-4">
                      <Icon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-foreground">{plan.name}</h3>
                    <div className="space-y-2">
                      <div>
                        <span className="text-5xl font-bold text-foreground">{plan.price}</span>
                        <span className="text-muted-foreground ml-2">{plan.period}</span>
                      </div>
                      <p className="text-muted-foreground">{plan.description}</p>
                    </div>
                  </div>
                  
                  <ul className="space-y-4 mb-8">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start">
                        <Check className="h-5 w-5 text-green-600 dark:text-green-400 mr-3 flex-shrink-0 mt-0.5" />
                        <span className="text-foreground/90">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <Button 
                    className={`w-full py-3 ${plan.popular ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700' : ''}`}
                    variant={plan.buttonVariant}
                    size="lg"
                    disabled={plan.disabled || isLoading === plan.priceId}
                    onClick={() => plan.priceId ? handleUpgrade(plan.priceId, plan.name) : window.location.href = '/contact'}
                  >
                    {isLoading === plan.priceId ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        {plan.buttonText}
                        {plan.name === 'Enterprise' ? <Crown className="ml-2 h-4 w-4" /> : <ArrowRight className="ml-2 h-4 w-4" />}
                      </>
                    )}
                  </Button>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Feature Comparison */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Compare Features
            </h2>
            <p className="text-xl text-muted-foreground">
              See exactly what's included in each plan
            </p>
          </div>

          <div className="space-y-8">
            {featureComparisons.map((category, categoryIndex) => (
              <MinimalCard key={categoryIndex} title={category.category} className="overflow-hidden">
                <div className="space-y-4">
                  {category.features.map((feature, featureIndex) => (
                    <div key={featureIndex} className="grid grid-cols-4 gap-4 items-center py-3 border-b border-border/50 last:border-b-0">
                      <div className="font-medium text-foreground">{feature.name}</div>
                      <div className="text-center text-muted-foreground">{feature.starter}</div>
                      <div className="text-center text-blue-600 dark:text-blue-400 font-semibold">{feature.professional}</div>
                      <div className="text-center text-purple-600 dark:text-purple-400 font-semibold">{feature.enterprise}</div>
                    </div>
                  ))}
                </div>
              </MinimalCard>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-xl text-muted-foreground">
              Everything you need to know about our pricing
            </p>
          </div>

          <div className="grid gap-6">
            <MinimalCard title="Can I change plans anytime?" description="Yes, you can upgrade or downgrade your plan at any time. Changes take effect immediately." />
            <MinimalCard title="Is there a free trial?" description="Yes! All paid plans come with a 14-day free trial. No credit card required to start." />
            <MinimalCard title="What payment methods do you accept?" description="We accept all major credit cards, PayPal, and can arrange invoicing for Enterprise customers." />
            <MinimalCard title="How does billing work?" description="You're billed monthly or annually based on your chosen plan. All plans include unlimited support." />
            <MinimalCard title="Can I cancel anytime?" description="Yes, you can cancel your subscription at any time. You'll continue to have access until the end of your billing period." />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <h2 className="text-4xl md:text-5xl font-bold">
            Ready to Transform Your Workflow?
          </h2>
          <p className="text-xl text-blue-100 max-w-3xl mx-auto">
            Join thousands of professionals who have revolutionized their document workflows with AI-powered intelligence.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/sign-up">
              <Button size="lg" variant="secondary" className="text-lg px-8 py-6 bg-white text-blue-600 hover:bg-gray-100 shadow-xl">
                <Sparkles className="mr-2 h-5 w-5" />
                Start Your Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-white text-white hover:bg-white/10">
                Contact Sales
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t border-border py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-4">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-primary mr-2" />
                <span className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                  AI PDF
                </span>
              </div>
              <p className="text-muted-foreground">
                Transforming documents into intelligent knowledge with AI that thinks, understands, and delivers.
              </p>
            </div>
            
            <div className="space-y-4">
              <h4 className="font-semibold text-foreground">Product</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">API</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Integrations</a></li>
              </ul>
            </div>
            
            <div className="space-y-4">
              <h4 className="font-semibold text-foreground">Company</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">About</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Contact</a></li>
              </ul>
            </div>
            
            <div className="space-y-4">
              <h4 className="font-semibold text-foreground">Support</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Status</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Privacy</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-border mt-12 pt-8 text-center text-muted-foreground">
            <p>&copy; 2025 AI PDF. All rights reserved. Built with ❤️ and Skiper UI.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
