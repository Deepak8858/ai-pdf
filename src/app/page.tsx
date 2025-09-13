'use client'

import { Button } from '@/components/ui/button'
import { SkiperCard } from '@/components/ui/skiper-card'
import AnimatedNumberRandom from '@/components/ui/animated-number-random'
import ThemeToggleButton from '@/components/ui/theme-toggle-button'
import FlipLink from '@/components/ui/text-effect-flipper'
import { EnhancedNavbar } from '@/components/enhanced-navbar'
import { Marquee } from '@/components/ui/marquee'
import { 
  FileText, 
  Brain, 
  Zap, 
  Shield, 
  Globe, 
  BarChart3,
  Check,
  ArrowRight,
  Sparkles,
  BookOpen,
  Cpu,
  Database,
  Lock,
  Layers,
  MessageSquare,
  TrendingUp,
  Users,
  Calendar,
  Settings
} from 'lucide-react'
import Link from 'next/link'
import { useState, useEffect } from 'react'

export default function Home() {
  const [stats, setStats] = useState({
    documents: 124567,
    insights: 89234,
    users: 15678
  })

  const [statsDiff, setStatsDiff] = useState({
    documents: 0.0564,
    insights: 0.0892,
    users: 0.0234
  })

  // Simulate real-time stats updates
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(prev => ({
        documents: prev.documents + Math.floor(Math.random() * 10),
        insights: prev.insights + Math.floor(Math.random() * 15),
        users: prev.users + Math.floor(Math.random() * 5)
      }))
      
      setStatsDiff({
        documents: (Math.random() - 0.5) * 0.1,
        insights: (Math.random() - 0.5) * 0.15,
        users: (Math.random() - 0.5) * 0.08
      })
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Intelligence',
      description: 'Revolutionary AI that understands context, extracts insights, and answers complex questions about your documents.',
      color: 'text-primary',
      bgClass: 'bg-gradient-to-br from-primary/10 to-primary/20',
      image: { light: '/features/ai-brain.svg', dark: '/features/ai-brain-dark.svg' },
      alt: 'AI Brain'
    },
    {
      icon: Cpu,
      title: 'OCR Excellence',
      description: 'State-of-the-art OCR technology that converts any scanned document to searchable, editable text with 99.9% accuracy.',
      color: 'text-secondary',
      bgClass: 'bg-gradient-to-br from-secondary/10 to-secondary/20',
      image: { light: '/features/ocr.svg', dark: '/features/ocr-dark.svg' },
      alt: 'OCR Technology'
    },
    {
      icon: Globe,
      title: 'Global Intelligence',
      description: 'Process documents in 100+ languages with real-time translation and cross-linguistic semantic understanding.',
      color: 'text-chart-2',
      bgClass: 'bg-gradient-to-br from-chart-2/10 to-chart-2/20',
      image: { light: '/features/global.svg', dark: '/features/global-dark.svg' },
      alt: 'Global Support'
    },
    {
      icon: Zap,
      title: 'Lightning Processing',
      description: 'Process thousands of documents simultaneously with our distributed cloud infrastructure.',
      color: 'text-chart-3',
      bgClass: 'bg-gradient-to-br from-chart-3/10 to-chart-3/20',
      image: { light: '/features/lightning.svg', dark: '/features/lightning-dark.svg' },
      alt: 'Fast Processing'
    },
    {
      icon: Shield,
      title: 'Fort Knox Security',
      description: 'Military-grade encryption, SOC 2 Type II compliance, and zero-trust architecture protect your data.',
      color: 'text-destructive',
      bgClass: 'bg-gradient-to-br from-destructive/10 to-destructive/20',
      image: { light: '/features/security.svg', dark: '/features/security-dark.svg' },
      alt: 'Security Shield'
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Real-time dashboards, predictive insights, and custom reports that turn data into actionable intelligence.',
      color: 'text-chart-1',
      bgClass: 'bg-gradient-to-br from-chart-1/10 to-chart-1/20',
      image: { light: '/features/analytics.svg', dark: '/features/analytics-dark.svg' },
      alt: 'Analytics Dashboard'
    }
  ]

  const plans = [
    {
      name: 'Starter',
      price: '$0',
      period: 'forever',
      description: 'Perfect for exploring possibilities',
      features: [
        '10 PDF uploads per month',
        'Basic AI analysis',
        'Text extraction & OCR',
        'Community support',
        'Export in multiple formats'
      ],
      cta: 'Start Free',
      popular: false,
      bgClass: 'bg-gradient-to-br from-muted/50 to-muted',
      borderClass: 'border-border'
    },
    {
      name: 'Professional',
      price: '$29',
      period: 'per month',
      description: 'For teams that need power',
      features: [
        '500 PDF uploads per month',
        'Advanced AI analysis',
        'Real-time collaboration',
        'API access & webhooks',
        'Priority support',
        'Custom integrations',
        'Advanced analytics'
      ],
      cta: 'Start Free Trial',
      popular: true,
      bgClass: 'bg-gradient-to-br from-primary/10 to-primary/20',
      borderClass: 'border-primary/30'
    },
    {
      name: 'Enterprise',
      price: '$149',
      period: 'per month',
      description: 'For organizations at scale',
      features: [
        'Unlimited PDF uploads',
        'Custom AI models',
        'Dedicated infrastructure',
        'White-label solutions',
        'SOC 2 Type II compliance',
        '24/7 dedicated support',
        'Custom SLA agreements',
        'Advanced security controls'
      ],
      cta: 'Contact Sales',
      popular: false,
      bgClass: 'bg-gradient-to-br from-secondary/10 to-secondary/20',
      borderClass: 'border-secondary/30'
    }
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Enhanced Navigation */}
      <EnhancedNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-muted/20 to-background">
        <div className="absolute inset-0 bg-grid-small-black/[0.2] dark:bg-grid-small-white/[0.2]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 text-center">
          <div className="space-y-12">
            <div className="space-y-6">
              <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold leading-tight">
                <span className="block text-foreground/90 leading-tight">Unlock the</span>
                <div className="block leading-tight">
                  <FlipLink href="https://x.com/yourhandle" >
                    Intelligence
                  </FlipLink>
                </div>
                <span className="block text-foreground/90 leading-tight">in Your PDFs</span>
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed px-4">
                Transform documents into intelligent knowledge bases with AI that thinks, understands, and delivers insights at the speed of thought.
              </p>
            </div>
            
            {/* Real-time Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-1xl mx-auto py-8">
              <div className="space-y-4 text-center">
                <div className="text-1xl font-bold text-primary mb-2">
                  <AnimatedNumberRandom value={stats.documents} diff={statsDiff.documents}/>
                </div>
                <p className="text-sm text-muted-foreground font-medium leading-snug px-2">Documents Processed</p>
              </div>
              <div className="space-y-4 text-center">
                <div className="text-1xl font-bold text-chart-3 mb-2">
                  <AnimatedNumberRandom value={stats.insights} diff={statsDiff.insights}/>
                </div>
                <p className="text-sm text-muted-foreground font-medium leading-snug px-2">AI Insights Generated</p>
              </div>
              <div className="space-y-4 text-center">
                <div className="text-1xl font-bold text-chart-1 mb-2">
                  <AnimatedNumberRandom value={stats.users} diff={statsDiff.users}/>
                </div>
                <p className="text-sm text-muted-foreground font-medium leading-snug px-2">Active Users</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center pt-4">
              <Link href="/auth/sign-up">
                <Button size="lg" className="text-lg px-10 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Start Free Trial
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="text-lg px-10 py-4 border-2 hover:bg-muted/50 rounded-xl">
                  See Pricing
                </Button>
              </Link>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed pt-4">
              ✨ No credit card required • 14-day free trial • Cancel anytime
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-32 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20 space-y-6">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
              Revolutionary Document Intelligence
            </h2>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
              Experience the next generation of document processing with AI that doesn't just read—it understands, analyzes, and delivers insights.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div key={index} className={`relative overflow-hidden rounded-3xl border border-border p-8 ${feature.bgClass} transition-all duration-300 hover:shadow-xl hover:scale-[1.02]`}>
                  <div className="flex items-start gap-6">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 shrink-0">
                      <Icon className="h-7 w-7 text-primary" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <h3 className="text-xl font-semibold text-foreground leading-tight">{feature.title}</h3>
                      <p className="text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20 space-y-6">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
              Choose Your Intelligence Level
            </h2>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Scale with plans designed for every stage of your journey.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {plans.map((plan, index) => (
              <div 
                key={index}
                className={`relative rounded-3xl border-2 p-10 ${plan.borderClass} ${plan.bgClass} ${
                  plan.popular ? 'scale-105 shadow-2xl ring-4 ring-blue-500/20' : 'shadow-lg'
                } transition-all duration-300 hover:shadow-xl hover:scale-[1.02]`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3 rounded-full text-sm font-semibold shadow-lg">
                      ⚡ Most Popular
                    </div>
                  </div>
                )}
                
                <div className="text-center mb-10 space-y-6">
                  <h3 className="text-2xl font-bold text-foreground leading-tight">{plan.name}</h3>
                  <div className="space-y-3">
                    <div>
                      <span className="text-5xl md:text-6xl font-bold text-foreground">{plan.price}</span>
                      <span className="text-muted-foreground ml-3 text-lg">{plan.period}</span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed text-lg">{plan.description}</p>
                  </div>
                </div>
                
                <ul className="space-y-5 mb-10">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start">
                      <Check className="h-5 w-5 text-secondary mr-4 flex-shrink-0 mt-1" />
                      <span className="text-foreground/90 leading-relaxed">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <Link href={plan.name === 'Enterprise' ? '/pricing' : '/auth/sign-up'}>
                  <Button 
                    className="w-full py-3" 
                    variant={plan.popular ? 'default' : 'outline'}
                    size="lg"
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section className="py-32 bg-muted/20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6 leading-tight">
              How It Works
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Transform your documents in three simple steps with our AI-powered intelligence.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-10 max-w-6xl mx-auto">
            {[
              {
                step: "01",
                title: "Upload Your Document",
                description: "Simply drag and drop your PDF files or click to upload. Our system supports multiple formats and processes them instantly with advanced OCR technology.",
                icon: FileText,
                color: "bg-blue-500/10 text-blue-600 dark:text-blue-400"
              },
              {
                step: "02", 
                title: "AI Analysis",
                description: "Our advanced AI analyzes your document content, extracting key insights, understanding context, and preparing intelligent responses.",
                icon: Brain,
                color: "bg-purple-500/10 text-purple-600 dark:text-purple-400"
              },
              {
                step: "03",
                title: "Get Insights",
                description: "Access intelligent summaries, ask questions about your content, and receive accurate answers based on deep document understanding.",
                icon: Sparkles,
                color: "bg-green-500/10 text-green-600 dark:text-green-400"
              }
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="text-center">
                  <div className="relative mb-8">
                    <div className={`inline-flex items-center justify-center w-20 h-20 rounded-3xl ${item.color} mb-6`}>
                      <item.icon className="h-10 w-10" />
                    </div>
                    <div className="absolute -top-4 -right-4 bg-primary text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center font-bold text-lg">
                      {item.step}
                    </div>
                  </div>
                  <h3 className="text-2xl font-semibold text-foreground mb-4 leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
                {index < 2 && (
                  <div className="hidden md:block absolute top-10 -right-5 w-10 h-px bg-border"></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section with Marquee */}
      <section className="py-32 overflow-hidden">
        <div className="container mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6 leading-tight">
              Trusted by Industry Leaders
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              See how professionals across industries are transforming their document workflows.
            </p>
          </div>
          
          {/* Main Testimonials Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
            {[
              {
                quote: "AI PDF transformed our document review process. What used to take hours now takes minutes.",
                author: "Sarah Chen",
                role: "Legal Director",
                company: "TechCorp Legal",
                avatar: "SC",
                rating: 5,
                verified: true
              },
              {
                quote: "The accuracy is incredible. Our compliance team can now process regulatory documents 10x faster.",
                author: "Michael Rodriguez",
                role: "Compliance Manager",
                company: "FinanceFirst",
                avatar: "MR",
                rating: 5,
                verified: true
              },
              {
                quote: "Game-changer for our research team. The AI insights help us discover patterns we never saw before.",
                author: "Dr. Emily Watson",
                role: "Research Lead",
                company: "MedTech Innovations",
                avatar: "EW",
                rating: 5,
                verified: true
              }
            ].map((testimonial, index) => (
              <div key={index} className="group bg-card border border-border rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 relative overflow-hidden">
                {/* Background Gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                {/* Verified Badge */}
                {testimonial.verified && (
                  <div className="absolute top-4 right-4 bg-green-500/10 text-green-600 text-xs font-medium px-2 py-1 rounded-full border border-green-500/20">
                    ✓ Verified
                  </div>
                )}
                
                <div className="relative z-10">
                  <div className="mb-6">
                    <div className="flex text-yellow-500 mb-4">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Sparkles key={i} className="h-5 w-5 fill-current" />
                      ))}
                    </div>
                    <p className="text-foreground/90 leading-relaxed text-lg font-medium">
                      "{testimonial.quote}"
                    </p>
                  </div>
                  <div className="flex items-center">
                    <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white font-bold text-lg mr-4 shadow-lg">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <div className="font-bold text-foreground text-lg">{testimonial.author}</div>
                      <div className="text-sm text-muted-foreground leading-snug">
                        {testimonial.role} at {testimonial.company}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Infinite Marquee of Additional Testimonials */}
          <div className="space-y-8">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-foreground mb-2">What Our Users Say</h3>
              <p className="text-muted-foreground">Join thousands of satisfied customers</p>
            </div>
            
            <Marquee pauseOnHover className="[--duration:30s]">
              {[
                { text: "Absolutely revolutionary! 🚀", author: "Alex Kim", role: "Data Scientist" },
                { text: "Best AI tool I've ever used ⭐", author: "Lisa Park", role: "Research Director" },
                { text: "Saved us 20 hours per week 💫", author: "James Wilson", role: "Operations Manager" },
                { text: "Incredible accuracy and speed ⚡", author: "Maria Garcia", role: "Legal Counsel" },
                { text: "Perfect for our workflow 🎯", author: "David Chen", role: "Product Manager" },
                { text: "Game-changing technology! 🔥", author: "Emma Davis", role: "Analytics Lead" },
                { text: "Exceeded all expectations ✨", author: "Tom Johnson", role: "VP Engineering" },
                { text: "Simply outstanding results 🏆", author: "Sophie Brown", role: "Research Lead" }
              ].map((testimonial, index) => (
                <div key={index} className="mx-4 bg-gradient-to-r from-card to-card/50 border border-border/50 rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow min-w-[300px] backdrop-blur-sm">
                  <p className="text-foreground font-medium mb-3 text-lg">
                    "{testimonial.text}"
                  </p>
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm mr-3">
                      {testimonial.author.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <div className="font-semibold text-foreground text-sm">{testimonial.author}</div>
                      <div className="text-xs text-muted-foreground">{testimonial.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </Marquee>

            {/* Second row in reverse direction */}
            <Marquee reverse pauseOnHover className="[--duration:25s]">
              {[
                { text: "Phenomenal AI capabilities 🤖", author: "Rachel Green", role: "CTO" },
                { text: "Boosted productivity 300% 📈", author: "Mike Taylor", role: "Operations Lead" },
                { text: "Seamless integration 🔗", author: "Anna White", role: "DevOps Engineer" },
                { text: "Outstanding customer support 💬", author: "Chris Lee", role: "Project Manager" },
                { text: "Impressive accuracy rates ✅", author: "Laura Martinez", role: "Quality Analyst" },
                { text: "Perfect for enterprise use 🏢", author: "Robert Zhang", role: "Enterprise Architect" },
                { text: "Transforms document workflows 📄", author: "Jennifer Adams", role: "Process Manager" },
                { text: "Incredible value for money 💰", author: "Kevin O'Connor", role: "Finance Director" }
              ].map((testimonial, index) => (
                <div key={index} className="mx-4 bg-gradient-to-l from-card to-card/50 border border-border/50 rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow min-w-[300px] backdrop-blur-sm">
                  <p className="text-foreground font-medium mb-3 text-lg">
                    "{testimonial.text}"
                  </p>
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-green-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm mr-3">
                      {testimonial.author.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <div className="font-semibold text-foreground text-sm">{testimonial.author}</div>
                      <div className="text-xs text-muted-foreground">{testimonial.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </Marquee>
          </div>
        </div>
      </section>

      {/* Integration Section */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 leading-tight">
              Seamless Integrations
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Connect with your favorite tools and platforms for a complete workflow solution.
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8 mb-16">
            {[
              { name: "Slack", icon: MessageSquare },
              { name: "Google Drive", icon: Database },
              { name: "Dropbox", icon: Layers },
              { name: "Microsoft 365", icon: Settings },
              { name: "Salesforce", icon: TrendingUp },
              { name: "Zapier", icon: Zap }
            ].map((integration, index) => (
              <div key={index} className="flex flex-col items-center p-6 bg-card border border-border rounded-xl hover:shadow-md transition-all group">
                <integration.icon className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors mb-3" />
                <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors text-center leading-snug">
                  {integration.name}
                </span>
              </div>
            ))}
          </div>
          
          <div className="text-center">
            <Button variant="outline" size="lg" className="px-8 py-3">
              <Layers className="h-5 w-5 mr-2" />
              View All Integrations
            </Button>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 leading-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Get answers to the most common questions about our AI-powered document analysis.
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8">
            {[
              {
                question: "How accurate is the AI analysis?",
                answer: "Our AI achieves 99.9% accuracy in text extraction and 95%+ accuracy in content analysis, continuously improving through machine learning."
              },
              {
                question: "What file formats are supported?",
                answer: "We support PDF, DOCX, TXT, and image formats (PNG, JPG). Files are processed with advanced OCR for scanned documents."
              },
              {
                question: "Is my data secure?",
                answer: "Yes, we use military-grade encryption, SOC 2 Type II compliance, and zero-trust architecture. Your data is never stored permanently."
              },
              {
                question: "Can I integrate with my existing tools?",
                answer: "Absolutely! We offer APIs, webhooks, and pre-built integrations with popular tools like Slack, Google Drive, and Salesforce."
              },
              {
                question: "What languages are supported?",
                answer: "We support 100+ languages with real-time translation and cross-linguistic semantic understanding capabilities."
              },
              {
                question: "Do you offer custom AI models?",
                answer: "Yes, Enterprise customers can access custom AI models trained specifically for their industry and use cases."
              }
            ].map((faq, index) => (
              <div key={index} className="bg-card border border-border rounded-xl p-6 hover:shadow-sm transition-shadow">
                <h3 className="font-semibold text-foreground mb-3 leading-tight">
                  {faq.question}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Button variant="outline" size="lg">
              <BookOpen className="h-5 w-5 mr-2" />
              View Documentation
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 bg-muted/20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 leading-tight">
              Trusted Worldwide
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Join thousands of organizations that rely on our AI-powered document intelligence.
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: "50K+", label: "Documents Processed Daily", icon: FileText },
              { value: "99.9%", label: "Uptime Guarantee", icon: Shield },
              { value: "100+", label: "Languages Supported", icon: Globe },
              { value: "500+", label: "Enterprise Customers", icon: Users }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="inline-flex items-center justify-center h-16 w-16 bg-primary/10 rounded-2xl mb-4">
                  <stat.icon className="h-8 w-8 text-primary" />
                </div>
                <div className="text-3xl lg:text-4xl font-bold text-foreground mb-2 leading-tight">
                  {stat.value}
                </div>
                <div className="text-muted-foreground leading-snug">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-primary via-chart-2 to-primary/80 text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <h2 className="text-4xl md:text-5xl font-bold">
            Ready to Revolutionize Your Workflow?
          </h2>
          <p className="text-xl text-primary-foreground/80 max-w-3xl mx-auto">
            Join thousands of professionals who have transformed their document workflows with AI that actually understands.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/sign-up">
              <Button size="lg" variant="secondary" className="text-lg px-8 py-6">
                <Sparkles className="mr-2 h-5 w-5" />
                Start Your Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10">
                View All Plans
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
            <p>&copy; 2025 AI PDF. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
