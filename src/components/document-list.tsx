'use client'

import { useState } from 'react'
import { Document } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  File, 
  Download, 
  Eye, 
  Trash2, 
  Search,
  Filter,
  Calendar,
  FileText,
  Play,
  Loader2
} from 'lucide-react'
import { formatBytes, formatDate } from '@/lib/utils'
import { toast } from 'sonner'

interface DocumentListProps {
  documents: Document[]
  onDocumentSelect?: (document: Document) => void
  onDocumentDelete?: (documentId: string) => void
  onDocumentUpdate?: () => void
  selectedDocument?: Document | null
  viewMode?: 'grid' | 'list'
}

export function DocumentList({ 
  documents, 
  onDocumentSelect, 
  onDocumentDelete,
  onDocumentUpdate,
  selectedDocument,
  viewMode = 'grid'
}: DocumentListProps) {
  const [processingDocs, setProcessingDocs] = useState<Set<string>>(new Set())

  const handleDownload = async (document: Document) => {
    try {
      const response = await fetch(`/api/documents/${document.id}/download`)
      if (!response.ok) throw new Error('Download failed')
      
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      if (typeof window !== 'undefined') {
        const a = window.document.createElement('a')
        a.href = url
        a.download = document.file_name
        window.document.body.appendChild(a)
        a.click()
        window.document.body.removeChild(a)
      }
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error('Failed to download document')
    }
  }

  const handleDelete = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return
    
    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE'
      })
      
      if (!response.ok) throw new Error('Delete failed')
      
      toast.success('Document deleted successfully')
      onDocumentDelete?.(documentId)
    } catch (error) {
      toast.error('Failed to delete document')
    }
  }

  const handleProcessNow = async (documentId: string) => {
    if (processingDocs.has(documentId)) return
    
    setProcessingDocs(prev => new Set(prev).add(documentId))
    
    try {
      toast.info('Starting document processing...')
      
      const response = await fetch('/api/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ documentId })
      })
      
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Processing failed')
      }
      
      const result = await response.json()
      toast.success(`Processing completed! Processed ${result.processedPages} pages.`)
      
      // Refresh the document list
      onDocumentUpdate?.()
      
    } catch (error) {
      console.error('Processing error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to process document')
    } finally {
      setProcessingDocs(prev => {
        const newSet = new Set(prev)
        newSet.delete(documentId)
        return newSet
      })
    }
  }

  const getStatusColor = (status: Document['upload_status']) => {
    switch (status) {
      case 'SUCCESS':
        return 'text-emerald-700 bg-emerald-100 border border-emerald-200'
      case 'PROCESSING':
        return 'text-amber-700 bg-amber-100 border border-amber-200'
      case 'FAILED':
        return 'text-red-700 bg-red-100 border border-red-200'
      case 'PENDING':
        return 'text-indigo-700 bg-indigo-100 border border-indigo-200'
      default:
        return 'text-slate-700 bg-slate-100 border border-slate-200'
    }
  }

  return (
    <div className="space-y-6">
      {/* Document List */}
      {documents.length === 0 ? (
        <div className="text-center py-16">
          <div className="bg-gradient-to-br from-muted/50 to-muted/30 rounded-2xl p-8 max-w-md mx-auto">
            <div className="p-4 rounded-full bg-gradient-to-r from-primary/10 to-primary/20 w-fit mx-auto mb-6">
              <FileText className="mx-auto h-12 w-12 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No documents found</h3>
            <p className="text-muted-foreground text-sm">
              Upload your first PDF to get started with AI-powered analysis
            </p>
          </div>
        </div>
      ) : (
        <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {documents.map((document) => (
            <div
              key={document.id}
              onClick={() => onDocumentSelect?.(document)}
              className={`bg-card border rounded-xl p-6 hover:shadow-lg transition-all duration-300 group cursor-pointer ${
                selectedDocument?.id === document.id 
                  ? 'border-primary shadow-lg ring-2 ring-primary/20' 
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  <div className={`p-3 rounded-lg group-hover:shadow-lg transition-shadow ${
                    document.upload_status === 'SUCCESS' 
                      ? 'bg-gradient-to-r from-emerald-500 to-green-500' 
                      : document.upload_status === 'PROCESSING'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                      : document.upload_status === 'FAILED'
                      ? 'bg-gradient-to-r from-red-500 to-pink-500'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                  }`}>
                    <FileText className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold truncate text-lg transition-colors ${
                      selectedDocument?.id === document.id 
                        ? 'text-primary' 
                        : 'text-foreground group-hover:text-primary'
                    }`}>
                      {document.file_name}
                    </h3>
                    <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                      <span className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        {formatDate(document.created_at)}
                      </span>
                      <span className="flex items-center">
                        <FileText className="h-3 w-3 mr-1" />
                        {document.page_count} pages
                      </span>
                    </div>
                    <div className="mt-3">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(document.upload_status)}`}>
                        {document.upload_status}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 flex-shrink-0 ml-4">
                  {(document.upload_status === 'PENDING' || document.upload_status === 'FAILED') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleProcessNow(document.id)}
                      disabled={processingDocs.has(document.id)}
                      title="Process document now"
                      className="border-amber-300 hover:bg-amber-50 text-amber-700"
                    >
                      {processingDocs.has(document.id) ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  {document.upload_status === 'SUCCESS' && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDocumentSelect?.(document)}
                        title="View document"
                        className="hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(document)}
                        title="Download document"
                        className="hover:bg-emerald-50 hover:text-emerald-600"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(document.id)}
                    className="hover:bg-red-50 hover:text-red-600"
                    title="Delete document"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {documents.length > 0 && (
        <div className="text-sm text-muted-foreground text-center py-4 border-t border-border">
          Showing {documents.length} document{documents.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  )
}
