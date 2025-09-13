'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useUser } from '@clerk/nextjs'
import { toast } from 'sonner'
import { formatBytes } from '@/lib/utils'
import { FileUploadProgress } from '@/components/ui/progress-indicator'
import { APIError } from '@/components/ui/error-state'

interface FileUploadProps {
  onUploadComplete?: (documentId: string) => void
  maxFiles?: number
  maxSize?: number
}

export function FileUpload({ 
  onUploadComplete, 
  maxFiles = 10, 
  maxSize = 200 * 1024 * 1024 // 200MB
}: FileUploadProps) {
  const { user } = useUser()
  const [uploading, setUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [uploadProgress, setUploadProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState('upload')
  const [uploadError, setUploadError] = useState<string | null>(null)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setUploadedFiles(prev => [...prev, ...acceptedFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles,
    maxSize,
    disabled: uploading
  })

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const uploadFiles = async () => {
    // TEMPORARY: For testing, allow upload without user or with mock user
    if (uploadedFiles.length === 0) return

    setUploading(true)
    setUploadError(null)
    setCurrentStep('upload')
    setUploadProgress(0)

    try {
      for (let i = 0; i < uploadedFiles.length; i++) {
        const file = uploadedFiles[i]
        
        // Update progress for current file
        setUploadProgress(Math.round((i / uploadedFiles.length) * 30)) // 30% for upload
        
        const formData = new FormData()
        formData.append('file', file)
        // TEMPORARY: Don't append userId for testing purposes
        // if (user) {
        //   formData.append('userId', user.id)
        // }

        setCurrentStep('upload')
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        let result
        try {
          result = await response.json()
        } catch (jsonError) {
          throw new Error(`Upload failed: ${response.status} ${response.statusText}`)
        }

        if (!response.ok) {
          throw new Error(result?.error || `Upload failed: ${response.status} ${response.statusText}`)
        }

        // Update progress for processing steps
        setCurrentStep('extract')
        setUploadProgress(50)
        
        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setCurrentStep('analyze')
        setUploadProgress(80)
        
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setCurrentStep('complete')
        setUploadProgress(100)

        if (result.success && onUploadComplete) {
          onUploadComplete(result.documentId)
        }
      }

      toast.success(`Successfully uploaded ${uploadedFiles.length} file(s)`)
      setUploadedFiles([])
      setUploadProgress(0)
      setCurrentStep('upload')
    } catch (error) {
      console.error('Upload error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Upload failed'
      setUploadError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="w-full space-y-4">
      {uploading ? (
        <FileUploadProgress 
          uploadProgress={uploadProgress}
          currentStep={currentStep}
          error={uploadError}
        />
      ) : uploadError ? (
        <APIError 
          error={uploadError}
          onRetry={() => {
            setUploadError(null)
            uploadFiles()
          }}
        />
      ) : (
        <>
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-gray-400'}
              ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            {isDragActive ? (
              <p className="text-lg">Drop the PDF files here...</p>
            ) : (
              <div>
                <p className="text-lg mb-2">Drag & drop PDF files here, or click to select</p>
                <p className="text-sm text-gray-500">
                  Maximum {maxFiles} files, up to {formatBytes(maxSize)} each
                </p>
              </div>
            )}
          </div>

          {uploadedFiles.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-medium">Files to upload:</h3>
              {uploadedFiles.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <File className="h-5 w-5 text-red-500" />
                    <div>
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-gray-500">{formatBytes(file.size)}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                    disabled={uploading}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                onClick={uploadFiles}
                disabled={uploading}
                className="w-full"
              >
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  `Upload ${uploadedFiles.length} file(s)`
                )}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
