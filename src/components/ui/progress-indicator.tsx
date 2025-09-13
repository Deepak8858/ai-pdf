'use client'

import { CheckCircle, Upload, Loader2, FileText, Brain, AlertTriangle } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent } from '@/components/ui/card'

interface ProcessingStep {
  id: string
  label: string
  status: 'pending' | 'active' | 'completed' | 'error'
  icon?: React.ComponentType<{ className?: string }>
}

interface ProcessingProgressProps {
  steps: ProcessingStep[]
  currentStep?: string
  progress?: number
  title?: string
  description?: string
}

export function ProcessingProgress({ 
  steps, 
  currentStep, 
  progress = 0, 
  title = "Processing Document",
  description = "Please wait while we process your document..."
}: ProcessingProgressProps) {
  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="p-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center">
            <h3 className="text-lg font-medium text-foreground">{title}</h3>
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{Math.round(progress)}% complete</span>
              <span>{progress < 100 ? 'Processing...' : 'Complete'}</span>
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-4">
            {steps.map((step, index) => {
              const Icon = step.icon || FileText
              const isActive = step.id === currentStep
              const isCompleted = step.status === 'completed'
              const isError = step.status === 'error'
              
              return (
                <div key={step.id} className="flex items-center space-x-3">
                  <div className={`
                    flex h-8 w-8 rounded-full items-center justify-center flex-shrink-0
                    ${isCompleted ? 'bg-secondary/10' : ''}
                    ${isActive ? 'bg-primary/10' : ''}
                    ${isError ? 'bg-destructive/10' : ''}
                    ${step.status === 'pending' ? 'bg-muted' : ''}
                  `}>
                    {isCompleted && <CheckCircle className="h-4 w-4 text-secondary" />}
                    {isActive && <Loader2 className="h-4 w-4 text-primary animate-spin" />}
                    {isError && <AlertTriangle className="h-4 w-4 text-destructive" />}
                    {step.status === 'pending' && <Icon className="h-4 w-4 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`
                      text-sm font-medium
                      ${isCompleted ? 'text-secondary' : ''}
                      ${isActive ? 'text-primary' : ''}
                      ${isError ? 'text-destructive' : ''}
                      ${step.status === 'pending' ? 'text-muted-foreground' : ''}
                    `}>
                      {step.label}
                    </p>
                  </div>
                  <div className="flex-shrink-0">
                    {isActive && (
                      <div className="flex space-x-1">
                        <div className="w-1 h-1 bg-primary rounded-full animate-pulse" />
                        <div className="w-1 h-1 bg-primary rounded-full animate-pulse [animation-delay:0.2s]" />
                        <div className="w-1 h-1 bg-primary rounded-full animate-pulse [animation-delay:0.4s]" />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Pre-defined processing steps for common workflows
export const DOCUMENT_UPLOAD_STEPS: ProcessingStep[] = [
  { id: 'upload', label: 'Uploading document', status: 'pending', icon: Upload },
  { id: 'extract', label: 'Extracting text content', status: 'pending', icon: FileText },
  { id: 'analyze', label: 'Analyzing with AI', status: 'pending', icon: Brain },
  { id: 'complete', label: 'Ready for questions', status: 'pending', icon: CheckCircle }
]

interface FileUploadProgressProps {
  uploadProgress: number
  currentStep: string
  error?: string
}

export function FileUploadProgress({ uploadProgress, currentStep, error }: FileUploadProgressProps) {
  const steps = DOCUMENT_UPLOAD_STEPS.map(step => ({
    ...step,
    status: error && step.id === currentStep ? 'error' as const
      : step.id === currentStep ? 'active' as const
      : DOCUMENT_UPLOAD_STEPS.findIndex(s => s.id === step.id) < DOCUMENT_UPLOAD_STEPS.findIndex(s => s.id === currentStep) ? 'completed' as const
      : 'pending' as const
  }))

  return (
    <ProcessingProgress
      steps={steps}
      currentStep={currentStep}
      progress={uploadProgress}
      title={error ? "Upload Failed" : "Processing Document"}
      description={error || "Please wait while we process your document..."}
    />
  )
}
