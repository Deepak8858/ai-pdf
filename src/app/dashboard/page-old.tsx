'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import { FileUpload } from '@/components/file-upload'
import { DocumentList } from '@/components/document-list'
import { AIAnalysis } from '@/components/ai-analysis'
import { DocumentChat } from '@/components/document-chat'
import { DocumentSummary } from '@/components/document-summary'
import { SubscriptionStatus } from '@/components/subscription-status'
import { Button } from '@/components/ui/button'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs'
import { 
  Upload, 
  FileText, 
  Brain, 
  BarChart3,
  Plus,
  Loader2,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  FileSearch,
  Crown,
  Settings
} from 'lucide-react'
import { Document } from '@/types'
import { toast } from 'sonner'
import { LoadingSpinner, PageLoading } from '@/components/ui/loading'
import { ErrorState } from '@/components/ui/error-state'

export default function DashboardPage() {
  const { user, isLoaded } = useUser()
  
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [analysisDialogOpen, setAnalysisDialogOpen] = useState(false)
  const [processingDocuments, setProcessingDocuments] = useState<Set<string>>(new Set())
  const finalizedOnce = useRef(false)

  // Parse query params once
  const query = useMemo(() => {
    if (typeof window === 'undefined') return null
    return new URLSearchParams(window.location.search)
  }, [])

  const fetchDocuments = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true)
      }
      
      const response = await fetch('/api/documents')
      const data = await response.json()
      
      if (data.success) {
        setDocuments(data.data)
        if (isRefresh) {
          toast.success('Documents refreshed successfully!')
        }
      } else {
        toast.error('Failed to fetch documents')
      }
    } catch (error) {
      console.error('Error fetching documents:', error)
      toast.error('Failed to fetch documents')
    } finally {
      setLoading(false)
      if (isRefresh) {
        setRefreshing(false)
      }
    }
  }

  // Auto-refresh pending/processing documents
  useEffect(() => {
    const hasPendingOrProcessing = documents.some(doc => 
      doc.upload_status === 'PENDING' || doc.upload_status === 'PROCESSING'
    )
    
    if (hasPendingOrProcessing) {
      const interval = setInterval(() => {
        fetchDocuments()
      }, 5000) // Check every 5 seconds
      
      return () => clearInterval(interval)
    }
  }, [documents])

  // Auto-process pending documents
  useEffect(() => {
    const pendingDocs = documents.filter(doc => doc.upload_status === 'PENDING')
    
    pendingDocs.forEach(async (doc) => {
      if (!processingDocuments.has(doc.id)) {
        setProcessingDocuments(prev => new Set(prev).add(doc.id))
        
        try {
          console.log('Triggering processing for document:', doc.id)
          const response = await fetch('/api/process', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ documentId: doc.id })
          })
          
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
            
            // Don't show error if document is already processed/processing
            if (response.status === 400 && errorData.error?.includes('already processed')) {
              console.log(`Document ${doc.file_name} already processed, skipping`)
              return
            }
            
            throw new Error(errorData.error || 'Failed to trigger processing')
          }
          
          toast.success(`Processing started for ${doc.file_name}`)
        } catch (error) {
          console.error('Failed to trigger processing:', error)
          // Only show error toast for non-duplicate processing issues
          if (!(error as Error).message?.includes('already processed')) {
            toast.error(`Failed to start processing for ${doc.file_name}`)
          }
        } finally {
          setProcessingDocuments(prev => {
            const newSet = new Set(prev)
            newSet.delete(doc.id)
            return newSet
          })
        }
      }
    })
  }, [documents, processingDocuments])

  useEffect(() => {
    if (isLoaded && user) {
      fetchDocuments()
    }
  }, [isLoaded, user])

  // Finalize subscription after returning from Stripe Checkout
  useEffect(() => {
    if (!isLoaded || !user) return
    if (finalizedOnce.current) return
    if (!query) return

    const success = query.get('success')
    const sessionId = query.get('session_id')

    if (success === 'true' && sessionId) {
      finalizedOnce.current = true
      ;(async () => {
        try {
          const res = await fetch('/api/stripe/finalize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId })
          })
          const data = await res.json()
          if (res.ok && data.success) {
            toast.success('Subscription updated successfully')
            // Remove query params from URL without reload
            const url = new URL(window.location.href)
            url.searchParams.delete('success')
            url.searchParams.delete('session_id')
            window.history.replaceState({}, '', url.toString())
          } else {
            console.error('Finalize failed:', data)
            toast.error('Could not finalize subscription')
          }
        } catch (err) {
          console.error('Finalize error:', err)
          toast.error('Could not finalize subscription')
        }
      })()
    }
  }, [isLoaded, user, query])

  // Show loading if Clerk hasn't loaded yet
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  // Show auth required if no user
  if (!user) {
    return (
      <ErrorState 
        title="Authentication Required"
        description="Please sign in to access the dashboard."
        onGoHome={() => window.location.href = '/auth/sign-in'}
      />
    )
  }

  const handleUploadComplete = (documentId: string) => {
    setUploadDialogOpen(false)
    toast.success('File uploaded successfully! Processing will begin shortly.')
    // Refresh documents list
    fetchDocuments()
  }

  const handleDocumentSelect = (document: Document) => {
    setSelectedDocument(document)
    setAnalysisDialogOpen(true)
  }

  const handleDocumentDelete = (documentId: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== documentId))
  }

  const handleMigration = async () => {
    try {
      setRefreshing(true)
      toast.info('Migrating documents...')
      
      const response = await fetch('/api/migrate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      })
      
      const result = await response.json()
      
      if (result.success) {
        toast.success(`Migration completed! ${result.results.migrated} documents ready, ${result.results.failed} marked as failed`)
        fetchDocuments()
      } else {
        toast.error('Migration failed: ' + result.error)
      }
    } catch (error) {
      console.error('Migration error:', error)
      toast.error('Migration failed')
    } finally {
      setRefreshing(false)
    }
  }

  const stats = {
    totalDocuments: documents.length,
    successfulDocuments: documents.filter(doc => doc.upload_status === 'SUCCESS').length,
    processingDocuments: documents.filter(doc => doc.upload_status === 'PROCESSING').length,
    pendingDocuments: documents.filter(doc => doc.upload_status === 'PENDING').length,
    failedDocuments: documents.filter(doc => doc.upload_status === 'FAILED').length,
    totalPages: documents.reduce((sum, doc) => sum + (doc.page_count || 0), 0)
  }

  if (!isLoaded) {
    return <PageLoading />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-purple-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                AI PDF Dashboard
              </h1>
              <p className="text-slate-600 mt-1">
                Welcome back, {user.firstName || user.emailAddresses[0]?.emailAddress}
              </p>
            </div>
            <div className="flex space-x-3">
              <Button
                onClick={handleMigration}
                variant="outline"
                size="sm"
                disabled={refreshing}
                className="border-slate-300 hover:bg-slate-50 text-slate-700"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Migrate
              </Button>
              <Button
                onClick={() => fetchDocuments(true)}
                variant="outline"
                size="sm"
                disabled={refreshing}
                className="border-slate-300 hover:bg-slate-50 text-slate-700"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="border-amber-300 hover:bg-amber-50 text-amber-700"
              >
                <a href="/pricing">
                  <Crown className="h-4 w-4 mr-2" />
                  Upgrade
                </a>
              </Button>
              <Button
                onClick={() => setUploadDialogOpen(true)}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg transform transition-all duration-200 hover:scale-105"
              >
                <Plus className="h-4 w-4 mr-2" />
                Upload PDF
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-white/70 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-indigo-100 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-gradient-to-r from-indigo-500 to-indigo-600">
                <FileText className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-slate-600 font-medium">Total Documents</p>
                <p className="text-2xl font-bold text-slate-800">{stats.totalDocuments}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-emerald-100 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600">
                <Brain className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-slate-600 font-medium">Ready for Analysis</p>
                <p className="text-2xl font-bold text-slate-800">{stats.successfulDocuments}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-amber-100 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600">
                <Upload className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-slate-600 font-medium">Processing</p>
                <p className="text-2xl font-bold text-slate-800">{stats.processingDocuments}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-orange-100 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600">
                <Loader2 className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-slate-600 font-medium">Pending</p>
                <p className="text-2xl font-bold text-slate-800">{stats.pendingDocuments}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-red-100 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-gradient-to-r from-red-500 to-red-600">
                <AlertCircle className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-slate-600 font-medium">Failed</p>
                <p className="text-2xl font-bold text-slate-800">{stats.failedDocuments}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Status */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Account & Billing</h2>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="border-purple-300 hover:bg-purple-50 text-purple-700"
            >
              <a href="/pricing">
                <Settings className="h-4 w-4 mr-2" />
                Manage
              </a>
            </Button>
          </div>
          <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg border border-purple-100">
            <SubscriptionStatus />
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-purple-50">
            <h3 className="text-lg font-semibold text-slate-800">Your Documents</h3>
            <p className="text-sm text-slate-600 mt-1">Manage and analyze your PDF documents</p>
          </div>
          <div className="p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="flex flex-col items-center space-y-4">
                  <div className="p-4 rounded-full bg-gradient-to-r from-indigo-100 to-purple-100">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                  </div>
                  <span className="text-slate-600 font-medium">Loading documents...</span>
                </div>
              </div>
            ) : (
              <DocumentList
                documents={documents}
                onDocumentSelect={handleDocumentSelect}
                onDocumentDelete={handleDocumentDelete}
                onDocumentUpdate={() => fetchDocuments()}
              />
            )}
          </div>
        </div>
      </div>

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-2xl bg-white/95 backdrop-blur-md border border-purple-200 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Upload PDF Documents
            </DialogTitle>
            <DialogDescription className="text-slate-600">
              Upload your PDF files to start analyzing them with AI tools.
            </DialogDescription>
          </DialogHeader>
          <FileUpload onUploadComplete={handleUploadComplete} />
        </DialogContent>
      </Dialog>

      {/* AI Analysis Dialog */}
      <Dialog open={analysisDialogOpen} onOpenChange={setAnalysisDialogOpen}>
        <DialogContent className="max-w-6xl h-[85vh] overflow-hidden bg-white/95 backdrop-blur-md border border-purple-200 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              AI Analysis - {selectedDocument?.file_name}
            </DialogTitle>
            <DialogDescription className="text-slate-600">
              Chat with your document, generate summaries, and extract insights.
            </DialogDescription>
          </DialogHeader>
          {selectedDocument && (
            <div className="flex-1 overflow-hidden">
              <Tabs defaultValue="chat" className="h-full flex flex-col">
                <TabsList className="grid w-full grid-cols-3 bg-gradient-to-r from-indigo-50 to-purple-50 border border-purple-200">
                  <TabsTrigger value="chat" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-indigo-600">
                    <MessageSquare className="h-4 w-4" />
                    Chat
                  </TabsTrigger>
                  <TabsTrigger value="summary" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-purple-600">
                    <FileSearch className="h-4 w-4" />
                    Summary
                  </TabsTrigger>
                  <TabsTrigger value="analysis" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-emerald-600">
                    <Brain className="h-4 w-4" />
                    Analysis
                  </TabsTrigger>
                </TabsList>
                <div className="flex-1 overflow-hidden mt-4">
                  <TabsContent value="chat" className="h-full mt-0">
                    <DocumentChat document={selectedDocument} className="h-full" />
                  </TabsContent>
                  <TabsContent value="summary" className="h-full mt-0">
                    <DocumentSummary document={selectedDocument} className="h-full" />
                  </TabsContent>
                  <TabsContent value="analysis" className="h-full mt-0">
                    <div className="h-full overflow-y-auto">
                      <AIAnalysis document={selectedDocument} />
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
