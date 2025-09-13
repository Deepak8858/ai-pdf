'use client'

import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
  onGoHome?: () => void
  className?: string
}

export function ErrorState({ 
  title = 'Something went wrong',
  description = 'An unexpected error occurred. Please try again.',
  onRetry,
  onGoHome,
  className 
}: ErrorStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 ${className}`}>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
          <CardTitle className="text-lg font-medium text-foreground">{title}</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col space-y-2">
            {onRetry && (
              <Button onClick={onRetry} className="w-full">
                <RefreshCw className="mr-2 h-4 w-4" />
                Try Again
              </Button>
            )}
            {onGoHome && (
              <Button onClick={onGoHome} variant="outline" className="w-full">
                <Home className="mr-2 h-4 w-4" />
                Go to Dashboard
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface APIErrorProps {
  error: any
  onRetry?: () => void
}

export function APIError({ error, onRetry }: APIErrorProps) {
  const getErrorMessage = (error: any) => {
    if (typeof error === 'string') return error
    if (error?.message) return error.message
    if (error?.error) return error.error
    return 'An unexpected error occurred'
  }

  const getErrorTitle = (error: any) => {
    if (error?.status === 401) return 'Authentication Required'
    if (error?.status === 403) return 'Access Denied'
    if (error?.status === 404) return 'Not Found'
    if (error?.status === 500) return 'Server Error'
    return 'Request Failed'
  }

  return (
    <ErrorState
      title={getErrorTitle(error)}
      description={getErrorMessage(error)}
      onRetry={onRetry}
      onGoHome={() => window.location.href = '/dashboard'}
    />
  )
}

export function NetworkError({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorState
      title="Connection Problem"
      description="Unable to connect to our servers. Please check your internet connection and try again."
      onRetry={onRetry}
    />
  )
}
