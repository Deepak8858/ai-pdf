'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { 
  Brain, 
  FileText, 
  MessageSquare, 
  Languages,
  Download,
  Loader2,
  Copy,
  Check,
  Sparkles,
  Zap
} from 'lucide-react'
import { Document } from '@/types'
import { toast } from 'sonner'

interface AIAnalysisProps {
  document: Document
}

type AnalysisType = 'summary' | 'qa' | 'extract' | 'translate'

export function AIAnalysis({ document }: AIAnalysisProps) {
  const [analysisType, setAnalysisType] = useState<AnalysisType>('summary')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string>('')
  const [question, setQuestion] = useState('')
  const [extractionType, setExtractionType] = useState('')
  const [targetLanguage, setTargetLanguage] = useState('')
  const [copied, setCopied] = useState(false)

  const handleAnalysis = async () => {
    setLoading(true)
    setResult('')

    try {
      const payload: any = {
        documentId: document.id,
        type: analysisType,
      }

      if (analysisType === 'qa' && question) {
        payload.prompt = question
      }
      
      if (analysisType === 'extract' && extractionType) {
        payload.extractionType = extractionType
      }
      
      if (analysisType === 'translate' && targetLanguage) {
        payload.targetLanguage = targetLanguage
      }

      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed')
      }

      setResult(data.result)
      toast.success('Analysis completed successfully!')
    } catch (error) {
      console.error('Analysis error:', error)
      toast.error(error instanceof Error ? error.message : 'Analysis failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(result)
      setCopied(true)
      toast.success('Copied to clipboard!')
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast.error('Failed to copy to clipboard')
    }
  }

  const downloadResult = () => {
    if (typeof window !== 'undefined') {
      const blob = new Blob([result], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = `${document.file_name}_${analysisType}.txt`
      window.document.body.appendChild(a)
      a.click()
      window.document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  const analysisOptions = [
    {
      type: 'summary' as const,
      icon: FileText,
      title: 'Summarize',
      description: 'Generate a comprehensive summary of the document',
      gradient: 'from-blue-500 to-cyan-500',
      bgColor: 'bg-blue-50 hover:bg-blue-100',
      borderColor: 'border-blue-200 hover:border-blue-300'
    },
    {
      type: 'qa' as const,
      icon: MessageSquare,
      title: 'Ask Question',
      description: 'Ask specific questions about the document content',
      gradient: 'from-green-500 to-emerald-500',
      bgColor: 'bg-green-50 hover:bg-green-100',
      borderColor: 'border-green-200 hover:border-green-300'
    },
    {
      type: 'extract' as const,
      icon: Brain,
      title: 'Extract Data',
      description: 'Extract specific types of data or information',
      gradient: 'from-purple-500 to-pink-500',
      bgColor: 'bg-purple-50 hover:bg-purple-100',
      borderColor: 'border-purple-200 hover:border-purple-300'
    },
    {
      type: 'translate' as const,
      icon: Languages,
      title: 'Translate',
      description: 'Translate the document to another language',
      gradient: 'from-orange-500 to-red-500',
      bgColor: 'bg-orange-50 hover:bg-orange-100',
      borderColor: 'border-orange-200 hover:border-orange-300'
    }
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Sparkles className="h-6 w-6 text-purple-500" />
          <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            AI Analysis Tools
          </h3>
          <Zap className="h-6 w-6 text-yellow-500" />
        </div>
        <p className="text-gray-600">Choose an analysis type to unlock insights from your document</p>
      </div>

      {/* Analysis Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {analysisOptions.map((option) => {
          const Icon = option.icon
          const isSelected = analysisType === option.type
          return (
            <button
              key={option.type}
              onClick={() => setAnalysisType(option.type)}
              className={`relative p-6 border-2 rounded-xl text-left transition-all duration-300 transform hover:scale-105 hover:shadow-lg ${
                isSelected
                  ? `${option.bgColor} ${option.borderColor} shadow-md`
                  : 'border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50'
              }`}
            >
              {isSelected && (
                <div className={`absolute inset-0 opacity-10 rounded-xl bg-gradient-to-r ${option.gradient}`} />
              )}
              <div className="flex items-start space-x-4 relative z-10">
                <div className={`p-3 rounded-lg bg-gradient-to-r ${option.gradient} text-white shadow-sm`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-lg mb-2">{option.title}</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">{option.description}</p>
                  {isSelected && (
                    <div className="mt-3 text-xs font-medium text-blue-600">
                      ✓ Selected
                    </div>
                  )}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Analysis Inputs */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <h4 className="font-semibold text-lg mb-4 text-gray-800">Configuration</h4>
        
        {analysisType === 'qa' && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Your Question</label>
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What would you like to know about this document?"
              className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500">Ask specific questions to get detailed answers about your document content.</p>
          </div>
        )}

        {analysisType === 'extract' && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">What to Extract</label>
            <Input
              value={extractionType}
              onChange={(e) => setExtractionType(e.target.value)}
              placeholder="e.g., tables, dates, names, financial data, contact information"
              className="w-full border-gray-300 focus:border-purple-500 focus:ring-purple-500"
            />
            <p className="text-xs text-gray-500">Specify the type of data you want to extract from the document.</p>
          </div>
        )}

        {analysisType === 'translate' && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Target Language</label>
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-orange-500 focus:ring-orange-500 bg-white"
              title="Select target language"
              aria-label="Select target language for translation"
            >
              <option value="">Select a language</option>
              <option value="Spanish">🇪🇸 Spanish</option>
              <option value="French">🇫🇷 French</option>
              <option value="German">🇩🇪 German</option>
              <option value="Italian">🇮🇹 Italian</option>
              <option value="Portuguese">🇵🇹 Portuguese</option>
              <option value="Chinese">🇨🇳 Chinese</option>
              <option value="Japanese">🇯🇵 Japanese</option>
              <option value="Korean">🇰🇷 Korean</option>
              <option value="Arabic">🇸🇦 Arabic</option>
              <option value="Russian">🇷🇺 Russian</option>
            </select>
            <p className="text-xs text-gray-500">Choose the language you want to translate your document to.</p>
          </div>
        )}

        {analysisType === 'summary' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-800">Summary Analysis</span>
            </div>
            <p className="text-sm text-blue-700">Generate a comprehensive summary of your document including key points, main topics, and actionable insights.</p>
          </div>
        )}

        <Button
          onClick={handleAnalysis}
          disabled={loading || (analysisType === 'qa' && !question) || 
                   (analysisType === 'extract' && !extractionType) ||
                   (analysisType === 'translate' && !targetLanguage)}
          className="w-full mt-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-3 px-6 rounded-lg transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Analyzing Document...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Start {analysisOptions.find(opt => opt.type === analysisType)?.title}
            </>
          )}
        </Button>
      </div>

      {/* Results */}
      {result && (
        <div className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-lg">Analysis Results</h4>
                  <p className="text-blue-100 text-sm">AI-powered insights from your document</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={copyToClipboard}
                  className="text-white hover:bg-white/20 transition-colors"
                  title="Copy to clipboard"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={downloadResult}
                  className="text-white hover:bg-white/20 transition-colors"
                  title="Download result"
                >
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6 max-h-96 overflow-y-auto">
              <div className="prose prose-slate max-w-none">
                <div className="text-gray-800 whitespace-pre-wrap font-medium text-[15px] leading-[1.7]">
                  {result.split('\n').map((line, index) => {
                    // Format markdown-style headers
                    if (line.startsWith('**') && line.endsWith('**')) {
                      const text = line.slice(2, -2)
                      return (
                        <div key={index} className="font-bold text-lg text-blue-700 mt-4 mb-2 first:mt-0">
                          {text}
                        </div>
                      )
                    }
                    // Format numbered lists
                    if (/^\d+\./.test(line.trim())) {
                      return (
                        <div key={index} className="ml-4 mb-2 text-gray-700">
                          <span className="font-medium text-blue-600">{line.match(/^\d+\./)?.[0]}</span>
                          <span className="ml-2">{line.replace(/^\d+\./, '').trim()}</span>
                        </div>
                      )
                    }
                    // Format bullet points
                    if (line.trim().startsWith('-') || line.trim().startsWith('•')) {
                      return (
                        <div key={index} className="ml-4 mb-1 text-gray-700 flex items-start">
                          <span className="text-blue-500 mr-2 mt-1">•</span>
                          <span>{line.replace(/^[-•]\s*/, '').trim()}</span>
                        </div>
                      )
                    }
                    // Regular paragraphs
                    if (line.trim()) {
                      return (
                        <div key={index} className="mb-3 text-gray-800">
                          {line}
                        </div>
                      )
                    }
                    // Empty lines
                    return <div key={index} className="h-2" />
                  })}
                </div>
              </div>
            </div>
            
            {/* Action buttons */}
            <div className="mt-4 flex gap-3">
              <Button
                onClick={copyToClipboard}
                variant="outline"
                className="flex-1 border-blue-200 text-blue-700 hover:bg-blue-50"
              >
                {copied ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy Results
                  </>
                )}
              </Button>
              <Button
                onClick={downloadResult}
                variant="outline"
                className="flex-1 border-green-200 text-green-700 hover:bg-green-50"
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
