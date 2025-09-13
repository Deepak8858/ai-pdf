'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  FileText, 
  Loader2,
  RefreshCw,
  Clock,
  BookOpen,
  List,
  Briefcase,
  AlignLeft,
  Circle
} from 'lucide-react'
import { Document } from '@/types'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface DocumentSummary {
  id: string
  summary_type: string
  summary_content: string
  created_at: string
  updated_at: string
}

interface DocumentSummaryProps {
  document: Document
  className?: string
}

const summaryTypes = {
  overview: { 
    label: 'Overview', 
    icon: BookOpen, 
    description: 'Comprehensive overview of main topics and structure'
  },
  keypoints: { 
    label: 'Key Points', 
    icon: List, 
    description: 'Main arguments and important facts'
  },
  executive: { 
    label: 'Executive Summary', 
    icon: Briefcase, 
    description: 'Critical information and actionable insights'
  },
  detailed: { 
    label: 'Detailed Summary', 
    icon: AlignLeft, 
    description: 'Comprehensive coverage of all major sections'
  },
  bullets: { 
    label: 'Bullet Points', 
    icon: Circle, 
    description: 'Clear bullet points organized by topics'
  }
}

export function DocumentSummary({ document, className }: DocumentSummaryProps) {
  const [summaries, setSummaries] = useState<DocumentSummary[]>([])
  const [selectedType, setSelectedType] = useState<string>('overview')
  const [currentSummary, setCurrentSummary] = useState<DocumentSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingSummaries, setLoadingSummaries] = useState(true)

  // Load existing summaries
  useEffect(() => {
    fetchSummaries()
  }, [document.id])

  // Update current summary when type changes
  useEffect(() => {
    const summary = summaries.find(s => s.summary_type === selectedType)
    setCurrentSummary(summary || null)
  }, [selectedType, summaries])

  const fetchSummaries = async () => {
    try {
      setLoadingSummaries(true)
      const response = await fetch(`/api/summary?documentId=${document.id}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch summaries')
      }

      const data = await response.json()
      setSummaries(data.summaries || [])
    } catch (error) {
      console.error('Error fetching summaries:', error)
      toast.error('Failed to load summaries')
    } finally {
      setLoadingSummaries(false)
    }
  }

  const generateSummary = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          documentId: document.id,
          summaryType: selectedType
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate summary')
      }

      const data = await response.json()
      
      // Update summaries list
      const newSummary: DocumentSummary = {
        id: `${document.id}-${selectedType}`,
        summary_type: selectedType,
        summary_content: data.summary,
        created_at: data.generatedAt,
        updated_at: data.generatedAt
      }

      setSummaries(prev => {
        const filtered = prev.filter(s => s.summary_type !== selectedType)
        return [newSummary, ...filtered]
      })

      setCurrentSummary(newSummary)
      toast.success('Summary generated successfully')
    } catch (error) {
      console.error('Summary generation error:', error)
      toast.error('Failed to generate summary')
    } finally {
      setLoading(false)
    }
  }

  const refreshSummary = () => {
    generateSummary()
  }

  // Gate summaries until document upload/processing succeeded
  // Our Document type exposes upload_status with 'SUCCESS' when ready
  if (document.upload_status !== 'SUCCESS') {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Document Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Document Processing Required</p>
            <p className="text-sm">
              The document needs to finish processing before generating summaries
            </p>
            <Badge variant="secondary" className="mt-2">
              Status: {document.upload_status}
            </Badge>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-purple-100">
        <CardTitle className="flex items-center gap-2 text-slate-800">
          <div className="p-2 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500">
            <FileText className="h-5 w-5 text-white" />
          </div>
          Document Summary
        </CardTitle>
        <div className="flex items-center gap-3 mt-4">
          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger className="w-[200px] border-purple-200 focus:border-indigo-500">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(summaryTypes).map(([key, type]) => (
                <SelectItem key={key} value={key}>
                  <div className="flex items-center gap-2">
                    <type.icon className="h-4 w-4" />
                    {type.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button
            onClick={currentSummary ? refreshSummary : generateSummary}
            disabled={loading}
            size="sm"
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : currentSummary ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {loading ? 'Generating...' : currentSummary ? 'Regenerate' : 'Generate'}
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {loadingSummaries ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : currentSummary ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 border border-indigo-200">
                  {summaryTypes[selectedType as keyof typeof summaryTypes]?.label}
                </Badge>
                <div className="flex items-center gap-1 text-sm text-slate-500">
                  <Clock className="h-4 w-4" />
                  {new Date(currentSummary.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
            
            <div className="text-sm text-slate-600 bg-purple-50 p-3 rounded-lg border border-purple-200">
              {summaryTypes[selectedType as keyof typeof summaryTypes]?.description}
            </div>

            <ScrollArea className="h-[400px] w-full rounded-lg border border-purple-200 p-4 bg-white">
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {currentSummary.summary_content}
              </div>
            </ScrollArea>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No Summary Available</p>
            <p className="text-sm mb-4">
              Generate a {summaryTypes[selectedType as keyof typeof summaryTypes]?.label.toLowerCase()} 
              {' '}for this document
            </p>
            <Button onClick={generateSummary} disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <FileText className="h-4 w-4 mr-2" />
              )}
              Generate Summary
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
