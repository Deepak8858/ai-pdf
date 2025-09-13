'use client'

import { useState, useEffect, useMemo } from 'react'
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  FileText,
  Plus,
  Upload,
  Brain,
  MessageSquare,
  Search,
  Eye,
  Download,
  Share,
  Trash2,
  Loader2,
  ChevronRight,
  Filter,
  FileSearch,
  Target,
  Layers,
  CheckCircle,
  AlertTriangle,
  Info,
  ExternalLink,
  Edit,
  Archive,
  Grid3X3,
  List,
  Save,
  X,
  Languages,
  FileDown,
  Crown,
  CreditCard,
  Zap,
  Lock
} from 'lucide-react'

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { FileUpload } from "@/components/file-upload"
import { AIAnalysis } from "@/components/ai-analysis"
import { DocumentSummary } from "@/components/document-summary"
import { SubscriptionStatus } from "@/components/subscription-status"
import { SubscriptionGuard } from "@/components/subscription-guard"
import ThemeToggleButton from "@/components/ui/theme-toggle-button"
import { useSubscription } from "@/hooks/useSubscription"

// Skipper UI components
import { SkiperCard } from "@/components/ui/skiper-card"
import { MinimalCard } from "@/components/ui/minimal-card"
import { SimpleNumber } from "@/components/ui/simple-number"
import AiInput from "@/components/ui/ai-input"
import BlurVignette from "@/components/ui/blur-vignette"
import { BadgeButton } from "@/components/ui/badge-button"

interface Document {
  id: string
  file_name: string
  file_size: string
  upload_status: string
  uploaded_at: string
  ai_summary?: string
  ai_insights?: string
  confidence?: number
}

interface Stats {
  totalDocuments: number
  processedToday: number
  totalInsights: number
  avgProcessingTime: number
}

interface Activity {
  id: string
  title: string
  description: string
  timestamp: string
  type: 'upload' | 'analysis' | 'chat' | 'download' | 'share'
}

interface ChatMessage {
  id: string
  content: string
  role: 'user' | 'assistant'
  timestamp: Date
}

export default function ModernDashboard() {
  const { user, isLoaded } = useUser()
  const router = useRouter()
  const { subscription, isLoading: subscriptionLoading } = useSubscription()
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  const [isAnalysisOpen, setIsAnalysisOpen] = useState(false)
  const [stats, setStats] = useState<Stats>({
    totalDocuments: 847,
    processedToday: 23,
    totalInsights: 892,
    avgProcessingTime: 2.4
  })

  // Payment & Subscription State
  const [billingLoading, setBillingLoading] = useState(false)
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false)

  // UI State
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [analysisDialogOpen, setAnalysisDialogOpen] = useState(false)
  const [chatDialogOpen, setChatDialogOpen] = useState(false)
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false)
  const [liveEditDialogOpen, setLiveEditDialogOpen] = useState(false)
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'processing' | 'analyzing' | 'failed'>('all')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')
  const [showSubscriptionPanel, setShowSubscriptionPanel] = useState(true)
  
  // Document State
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  
  // Live Edit State
  const [liveEditMode, setLiveEditMode] = useState(false)
  const [editingDocument, setEditingDocument] = useState<Document | null>(null)
  const [documentContent, setDocumentContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  
  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  // Fetch documents
  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const response = await fetch('/api/documents')
        if (response.ok) {
          const data = await response.json()
          setDocuments(data.documents || [])
        }
      } catch (error) {
        console.error('Error fetching documents:', error)
      } finally {
        setLoading(false)
      }
    }

    if (isLoaded && user) {
      fetchDocuments()
    }
  }, [isLoaded, user])

  // Filter documents based on search query and status
  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      const matchesSearch = doc.file_name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = filterStatus === 'all' || doc.upload_status.toLowerCase() === filterStatus
      return matchesSearch && matchesStatus
    })
  }, [documents, searchQuery, filterStatus])

  // Quick actions
  const quickSummarize = async (document: Document) => {
    setSelectedDocument(document)
    setSummaryDialogOpen(true)
  }

  const quickTranslate = async (document: Document) => {
    console.log('Translating document:', document.file_name)
  }

  // Chat functionality
  const sendChatMessage = async (message: string) => {
    if (!selectedDocument || !message.trim()) return

    setChatLoading(true)
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      content: message,
      role: 'user',
      timestamp: new Date()
    }

    setChatMessages(prev => [...prev, userMessage])
    setChatInput('')

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: selectedDocument.id,
          message: message,
          userId: user?.id
        })
      })

      if (response.ok) {
        const data = await response.json()
        const aiMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          content: data.response,
          role: 'assistant',
          timestamp: new Date()
        }
        setChatMessages(prev => [...prev, aiMessage])
      } else {
        throw new Error('Failed to send message')
      }
    } catch (error) {
      console.error('Error sending chat message:', error)
    } finally {
      setChatLoading(false)
    }
  }

  // Live Edit Functions
  const startLiveEdit = async (document: Document) => {
    try {
      setLiveEditMode(true)
      setEditingDocument(document)
      setLiveEditDialogOpen(true)
      
      const response = await fetch(`/api/documents/${document.id}/content`)
      if (response.ok) {
        const data = await response.json()
        setDocumentContent(data.content || '')
        setOriginalContent(data.content || '')
      }
    } catch (error) {
      console.error('Error starting live edit:', error)
    }
  }

  const saveLiveEdit = async () => {
    if (!editingDocument) return

    try {
      const response = await fetch(`/api/documents/${editingDocument.id}/content`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: documentContent })
      })

      if (response.ok) {
        setLiveEditMode(false)
        setEditingDocument(null)
        setLiveEditDialogOpen(false)
        window.location.reload()
      }
    } catch (error) {
      console.error('Error saving live edit:', error)
    }
  }

  const cancelLiveEdit = () => {
    setLiveEditMode(false)
    setEditingDocument(null)
    setLiveEditDialogOpen(false)
    setDocumentContent('')
  }

  // Payment & Subscription Functions
  const handleUpgrade = async (plan: 'pro' | 'plus') => {
    if (!user) return
    
    setBillingLoading(true)
    try {
      // Use actual Stripe price IDs from environment variables
      const priceId = plan === 'pro' ? 'price_1RxOmIFdz0OLRqIZ3MkHIsA1' : 'price_1RxOmgFdz0OLRqIZSEVQKNOy'
      
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: priceId,
          plan: plan
        })
      })

      if (response.ok) {
        const { url } = await response.json()
        window.location.href = url
      } else {
        const error = await response.json()
        console.error('Checkout session error:', error)
      }
    } catch (error) {
      console.error('Error creating checkout session:', error)
    } finally {
      setBillingLoading(false)
    }
  }

  const handleManageBilling = async () => {
    if (!user) return
    
    setBillingLoading(true)
    try {
      const response = await fetch('/api/stripe/create-portal-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: user.id,
          returnUrl: `${window.location.origin}/dashboard`
        })
      })

      if (response.ok) {
        const { url } = await response.json()
        window.location.href = url
      }
    } catch (error) {
      console.error('Error creating portal session:', error)
    } finally {
      setBillingLoading(false)
    }
  }

  // Authentication Protection
  useEffect(() => {
    if (isLoaded && !user) {
      router.push('/auth/sign-in?redirect=/dashboard')
    }
  }, [isLoaded, user, router])

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-4">
        <h1 className="text-2xl font-bold text-foreground">Please sign in to access your dashboard</h1>
        <p className="text-muted-foreground">You need to be authenticated to view your documents.</p>
        <Link href="/auth/sign-in">
          <Button>Sign In</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center">
                <div className="relative">
                  <FileText className="h-8 w-8 text-primary mr-2" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse" />
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                  AI PDF
                </span>
              </Link>
              <div className="hidden md:flex items-center space-x-2">
                <div className="w-px h-6 bg-border" />
                <span className="text-sm text-muted-foreground">Dashboard</span>
                {liveEditMode && (
                  <>
                    <div className="w-px h-6 bg-border" />
                    <span className="text-sm text-yellow-600 dark:text-yellow-400 font-medium">Live Edit Mode</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {liveEditMode && (
                <div className="flex items-center space-x-2">
                  <Button onClick={saveLiveEdit} size="sm" className="bg-green-600 hover:bg-green-700">
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                  <Button onClick={cancelLiveEdit} size="sm" variant="outline">
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              )}
              <ThemeToggleButton />
              <Button
                variant="default"
                onClick={() => setUploadDialogOpen(true)}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Upload PDF
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950/20 dark:to-indigo-950/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">
                Total Documents
              </CardTitle>
              <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.totalDocuments}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950/20 dark:to-emerald-950/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">
                Processed Today
              </CardTitle>
              <Target className="h-4 w-4 text-green-600 dark:text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{stats.processedToday}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-950/20 dark:to-pink-950/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">
                AI Insights
              </CardTitle>
              <Brain className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{stats.totalInsights}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-orange-100 dark:from-yellow-950/20 dark:to-orange-950/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-yellow-700 dark:text-yellow-300">
                Avg Processing
              </CardTitle>
              <Layers className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">{stats.avgProcessingTime}s</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className={`grid grid-cols-1 gap-8 ${showSubscriptionPanel ? 'lg:grid-cols-4' : 'lg:grid-cols-1'}`}>
          {/* Documents Section */}
          <div className={`space-y-6 ${showSubscriptionPanel ? 'lg:col-span-3' : 'lg:col-span-1'}`}>
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search documents..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center border border-input rounded-lg">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 ${viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'} rounded-l-lg transition-colors`}
                    aria-label="Grid view"
                    title="Grid view"
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'} rounded-r-lg transition-colors`}
                    aria-label="List view"
                    title="List view"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Documents Grid/List */}
            <div className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">No documents found</h3>
                  <p className="text-muted-foreground mb-6">
                    {searchQuery ? 'Try adjusting your search terms' : 'Upload your first PDF to get started with AI analysis'}
                  </p>
                  <Button onClick={() => setUploadDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Upload Your First PDF
                  </Button>
                </div>
              ) : (
                filteredDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className={`group relative flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-all hover:bg-accent ${
                      selectedDocument?.id === doc.id ? 'border-primary bg-accent' : 'border-border'
                    }`}
                    onClick={() => setSelectedDocument(doc)}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="relative">
                        <FileText className="h-8 w-8 text-primary" />
                        {doc.upload_status === 'SUCCESS' && (
                          <CheckCircle className="absolute -top-1 -right-1 h-4 w-4 text-green-500 bg-background rounded-full" />
                        )}
                        {doc.upload_status === 'PROCESSING' && (
                          <Loader2 className="absolute -top-1 -right-1 h-4 w-4 text-yellow-500 bg-background rounded-full animate-spin" />
                        )}
                        {doc.upload_status === 'FAILED' && (
                          <AlertTriangle className="absolute -top-1 -right-1 h-4 w-4 text-red-500 bg-background rounded-full" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground truncate">{doc.file_name}</h3>
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <span>Size: {doc.file_size}</span>
                          <span>Uploaded: {new Date(doc.uploaded_at).toLocaleDateString()}</span>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            doc.upload_status === 'SUCCESS' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                            doc.upload_status === 'PROCESSING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            doc.upload_status === 'FAILED' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                            'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                          }`}>
                            {doc.upload_status}
                          </span>
                        </div>
                      </div>
                      {doc.confidence && (
                        <div className="hidden sm:flex items-center space-x-2">
                          <span className="text-sm text-muted-foreground">Confidence:</span>
                          <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary transition-all duration-300"
                              style={{ width: `${doc.confidence}%` }}
                            />
                          </div>
                        </div>
                      )}
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="sm" title="View Details">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" title="Download">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" title="Share">
                          <Share className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" title="Delete" className="text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sidebar */}
          {showSubscriptionPanel && (
            <div className="space-y-6">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Streamline your workflow</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    onClick={() => setUploadDialogOpen(true)}
                    className="w-full justify-start"
                    variant="secondary"
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Document
                  </Button>

                  <Button
                    onClick={() => setAnalysisDialogOpen(true)}
                    className="w-full justify-start"
                    variant="secondary"
                    disabled={!selectedDocument}
                  >
                    <Brain className="mr-2 h-4 w-4" />
                    AI Analysis
                  </Button>

                  <SubscriptionGuard 
                    requiredPlan="pro" 
                    feature="AI Chat"
                    description="Chat with AI about your documents"
                    fallbackComponent={
                      <Button
                        onClick={() => setUpgradeDialogOpen(true)}
                        className="w-full justify-start relative"
                        variant="secondary"
                        disabled={!selectedDocument}
                      >
                        <Lock className="mr-2 h-4 w-4" />
                        AI Chat (Pro)
                        <Crown className="ml-auto h-4 w-4 text-yellow-500" />
                      </Button>
                    }
                  >
                    <Button
                      onClick={() => setChatDialogOpen(true)}
                      className="w-full justify-start"
                      variant="secondary"
                      disabled={!selectedDocument}
                    >
                      <MessageSquare className="mr-2 h-4 w-4" />
                      AI Chat
                    </Button>
                  </SubscriptionGuard>

                  <Button
                    onClick={() => selectedDocument && quickSummarize(selectedDocument)}
                    className="w-full justify-start"
                    variant="secondary"
                    disabled={!selectedDocument}
                  >
                    <FileSearch className="mr-2 h-4 w-4" />
                    Quick Summary
                  </Button>

                  <SubscriptionGuard 
                    requiredPlan="plus" 
                    feature="Document Translation"
                    description="Translate documents to multiple languages"
                    fallbackComponent={
                      <Button
                        onClick={() => setUpgradeDialogOpen(true)}
                        className="w-full justify-start relative"
                        variant="secondary"
                        disabled={!selectedDocument}
                      >
                        <Lock className="mr-2 h-4 w-4" />
                        Translate (Plus)
                        <Crown className="ml-auto h-4 w-4 text-yellow-500" />
                      </Button>
                    }
                  >
                    <Button
                      onClick={() => selectedDocument && quickTranslate(selectedDocument)}
                      className="w-full justify-start"
                      variant="secondary"
                      disabled={!selectedDocument}
                    >
                      <Languages className="mr-2 h-4 w-4" />
                      Translate
                    </Button>
                  </SubscriptionGuard>
                </CardContent>
              </Card>

              {/* Selected Document Info */}
              {selectedDocument && (
                <Card>
                  <CardHeader>
                    <CardTitle>Selected Document</CardTitle>
                    <CardDescription>{selectedDocument.file_name}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Status</span>
                        <span className={`font-medium ${
                          selectedDocument.upload_status === 'SUCCESS' ? 'text-green-600' :
                          selectedDocument.upload_status === 'PROCESSING' ? 'text-yellow-600' :
                          selectedDocument.upload_status === 'FAILED' ? 'text-red-600' : 'text-muted-foreground'
                        }`}>
                          {selectedDocument.upload_status}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Size</span>
                        <span className="text-sm text-foreground">{selectedDocument.file_size}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Uploaded</span>
                        <span className="text-sm text-foreground">
                          {new Date(selectedDocument.uploaded_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1">
                        <Eye className="mr-2 h-3 w-3" />
                        View
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1">
                        <Download className="mr-2 h-3 w-3" />
                        Download
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Subscription & Billing */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Crown className="h-5 w-5 text-yellow-500" />
                    Subscription
                  </CardTitle>
                  <CardDescription>
                    {subscriptionLoading ? 'Loading...' : `Current plan: ${subscription.plan}`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!subscriptionLoading && (
                    <>
                      {subscription.hasSubscription ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Status</span>
                            <Badge variant="default" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                              <CheckCircle className="mr-1 h-3 w-3" />
                              Active
                            </Badge>
                          </div>
                          
                          {subscription.currentPeriodEnd && (
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Next billing</span>
                              <span>{new Date(subscription.currentPeriodEnd).toLocaleDateString()}</span>
                            </div>
                          )}

                          <Button 
                            onClick={handleManageBilling}
                            disabled={billingLoading}
                            className="w-full"
                            variant="outline"
                          >
                            {billingLoading ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                              <CreditCard className="mr-2 h-4 w-4" />
                            )}
                            Manage Billing
                          </Button>
                        </>
                      ) : (
                        <>
                          <div className="text-center space-y-2">
                            <p className="text-sm text-muted-foreground">
                              Upgrade to unlock advanced AI features
                            </p>
                            <div className="space-y-2">
                              <Button 
                                onClick={() => handleUpgrade('pro')}
                                disabled={billingLoading}
                                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                              >
                                {billingLoading ? (
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                  <Zap className="mr-2 h-4 w-4" />
                                )}
                                Upgrade to Pro
                              </Button>
                              
                              <Button 
                                onClick={() => handleUpgrade('plus')}
                                disabled={billingLoading}
                                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                              >
                                {billingLoading ? (
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                  <Crown className="mr-2 h-4 w-4" />
                                )}
                                Upgrade to Plus
                              </Button>
                            </div>
                          </div>

                          <div className="pt-2 space-y-1 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              <span>Unlimited document uploads</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              <span>Advanced AI analysis</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              <span>Priority support</span>
                            </div>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* AI Chat Quick Access */}
              <Card>
                <CardHeader>
                  <CardTitle>AI Assistant</CardTitle>
                  <CardDescription>Ask anything about your documents</CardDescription>
                </CardHeader>
                <CardContent>
                  <input 
                    type="text" 
                    placeholder="What would you like to know about your documents?"
                    className="w-full px-3 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload New Document</DialogTitle>
            <DialogDescription>
              Upload a PDF document for AI analysis and insights
            </DialogDescription>
          </DialogHeader>
          <FileUpload
            onUploadComplete={() => {
              setUploadDialogOpen(false)
              window.location.reload()
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Analysis Dialog */}
      <Dialog open={analysisDialogOpen} onOpenChange={setAnalysisDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>AI Analysis</DialogTitle>
            <DialogDescription>
              AI-powered analysis of your document
            </DialogDescription>
          </DialogHeader>
          {selectedDocument && (
            <AIAnalysis
              document={selectedDocument}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Chat Dialog */}
      <Dialog open={chatDialogOpen} onOpenChange={setChatDialogOpen}>
        <DialogContent className="max-w-4xl h-[600px] flex flex-col">
          <DialogHeader>
            <DialogTitle>AI Chat</DialogTitle>
            <DialogDescription>
              Chat with AI about your document: {selectedDocument?.file_name}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 flex flex-col space-y-4">
            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto space-y-4 p-4 border border-border rounded-lg">
              {chatMessages.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2" />
                  <p>Start a conversation about your document</p>
                </div>
              ) : (
                chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-lg ${
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted text-muted-foreground p-3 rounded-lg">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendChatMessage(chatInput)}
                placeholder="Ask a question about your document..."
                className="flex-1 px-3 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                disabled={chatLoading}
              />
              <Button
                onClick={() => sendChatMessage(chatInput)}
                disabled={!chatInput.trim() || chatLoading}
              >
                {chatLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Summary Dialog */}
      <Dialog open={summaryDialogOpen} onOpenChange={setSummaryDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Document Summary</DialogTitle>
            <DialogDescription>
              AI-generated summary of your document
            </DialogDescription>
          </DialogHeader>
          {selectedDocument && (
            <DocumentSummary
              document={selectedDocument}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Live Edit Dialog */}
      {liveEditMode && editingDocument && (
        <Dialog open={liveEditDialogOpen} onOpenChange={setLiveEditDialogOpen}>
          <DialogContent className="max-w-6xl h-[80vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Live Edit: {editingDocument.file_name}</DialogTitle>
              <DialogDescription>
                Edit document content in real-time
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 flex flex-col space-y-4">
              <textarea
                value={documentContent}
                onChange={(e) => setDocumentContent(e.target.value)}
                className="flex-1 p-4 border border-input rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Document content will appear here..."
              />

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={cancelLiveEdit}>
                  Cancel
                </Button>
                <Button onClick={saveLiveEdit} className="bg-green-600 hover:bg-green-700">
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Upgrade Dialog */}
      <Dialog open={upgradeDialogOpen} onOpenChange={setUpgradeDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-yellow-500" />
              Upgrade Your Plan
            </DialogTitle>
            <DialogDescription>
              Choose a plan that fits your needs
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Pro Plan */}
            <Card className="border-2 border-blue-200 dark:border-blue-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5 text-blue-500" />
                  Pro Plan
                </CardTitle>
                <CardDescription>Perfect for professionals</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Unlimited document uploads</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Advanced AI chat</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Priority processing</span>
                  </div>
                </div>
                <Button 
                  onClick={() => handleUpgrade('pro')}
                  disabled={billingLoading}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {billingLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Zap className="mr-2 h-4 w-4" />
                  )}
                  Upgrade to Pro
                </Button>
              </CardContent>
            </Card>

            {/* Plus Plan */}
            <Card className="border-2 border-purple-200 dark:border-purple-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Crown className="h-5 w-5 text-purple-500" />
                  Plus Plan
                </CardTitle>
                <CardDescription>Ultimate AI experience</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Everything in Pro</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Document translation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Advanced analytics</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>24/7 support</span>
                  </div>
                </div>
                <Button 
                  onClick={() => handleUpgrade('plus')}
                  disabled={billingLoading}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  {billingLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Crown className="mr-2 h-4 w-4" />
                  )}
                  Upgrade to Plus
                </Button>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
