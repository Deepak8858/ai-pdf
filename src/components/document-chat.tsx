'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  Send, 
  Bot, 
  User, 
  Loader2,
  MessageSquare,
  Trash2,
  Sparkles,
  Zap
} from 'lucide-react'
import { Document } from '@/types'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

interface DocumentChatProps {
  document: Document
  className?: string
}

export function DocumentChat({ document, className }: DocumentChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentMessage, setCurrentMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const sendMessage = async () => {
    if (!currentMessage.trim() || loading) return

    const userMessage: ChatMessage = {
      role: 'user',
      content: currentMessage.trim(),
      timestamp: new Date().toISOString()
    }

    setMessages(prev => [...prev, userMessage])
    setCurrentMessage('')
    setLoading(true)

    try {
      console.log('Sending chat request to /api/chat with:', {
        message: userMessage.content,
        documentId: document.id,
        chatHistoryLength: messages.length
      })

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage.content,
          documentId: document.id,
          chatHistory: messages
        }),
      })

      console.log('Chat API response status:', response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Chat API error response:', errorText)
        
        let errorMessage = 'Failed to get response'
        if (response.status === 404) {
          errorMessage = 'Chat service is not available'
        } else if (response.status === 401) {
          errorMessage = 'Please sign in to use chat'
        } else if (response.status === 500) {
          errorMessage = 'Server error - please try again later'
        }
        
        throw new Error(`${errorMessage} (Status: ${response.status})`)
      }

      const data = await response.json()
      console.log('Chat API response data:', data)
      
      // Handle different response formats
      const responseMessage = data.message || data.response || 'No response received'
      
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: responseMessage,
        timestamp: data.timestamp || new Date().toISOString()
      }

      setMessages(prev => [...prev, assistantMessage])
      toast.success('Response received!')
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message. Please try again.'
      toast.error(errorMessage)
      
      // Add an error message to the chat instead of removing the user message
      const errorAssistantMessage: ChatMessage = {
        role: 'assistant',
        content: `I apologize, but I encountered an error: ${errorMessage}. Please try again or contact support if the problem persists.`,
        timestamp: new Date().toISOString()
      }
      
      setMessages(prev => [...prev, errorAssistantMessage])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const clearChat = () => {
    setMessages([])
    toast.success('Chat conversation cleared!')
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <Card className={cn('flex flex-col h-[600px] shadow-lg border-0 bg-gradient-to-br from-white to-purple-50/30', className)}>
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 rounded-t-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Chat with Document</h3>
              <p className="text-indigo-100 text-sm truncate max-w-[200px]">{document.file_name}</p>
            </div>
          </div>
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              className="text-white hover:bg-white/20 transition-colors backdrop-blur-sm"
              title="Clear conversation"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-6">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-8 max-w-md mx-auto">
                <div className="bg-gradient-to-r from-indigo-500 to-purple-500 p-3 rounded-xl w-fit mx-auto mb-4">
                  <Bot className="h-8 w-8 text-white" />
                </div>
                <h4 className="text-lg font-semibold text-slate-800 mb-2">Start a conversation</h4>
                <p className="text-slate-600 text-sm leading-relaxed">Ask questions about your document content and get AI-powered insights instantly</p>
                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Sparkles className="h-3 w-3" />
                  <span>Powered by advanced AI</span>
                  <Zap className="h-3 w-3" />
                </div>
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  'flex gap-4',
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                {message.role === 'assistant' && (
                  <Avatar className="h-10 w-10 border-2 border-white shadow-md">
                    <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                      <Bot className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
                
                <div
                  className={cn(
                    'max-w-[80%] rounded-2xl px-4 py-3 shadow-sm',
                    message.role === 'user'
                      ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white ml-16'
                      : 'bg-white border border-purple-200 text-slate-800'
                  )}
                >
                  <div className="whitespace-pre-wrap text-sm leading-relaxed font-medium">{message.content}</div>
                  <div className={cn(
                    "text-xs mt-2 font-medium",
                    message.role === 'user' ? 'text-indigo-100' : 'text-slate-500'
                  )}>
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </div>
                </div>

                {message.role === 'user' && (
                  <Avatar className="h-10 w-10 border-2 border-white shadow-md">
                    <AvatarFallback className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white">
                      <User className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))
          )}
          
          {loading && (
            <div className="flex gap-4 justify-start">
              <Avatar className="h-10 w-10 border-2 border-white shadow-md">
                <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
                  <Bot className="h-5 w-5" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-gradient-to-r from-slate-100 to-purple-100 rounded-2xl px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                  <span className="text-sm text-slate-600 font-medium">AI is thinking...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border-t border-purple-200">
        <div className="flex gap-3">
          <Input
            ref={inputRef}
            value={currentMessage}
            onChange={(e) => setCurrentMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask a question about this document..."
            disabled={loading}
            className="flex-1 border-purple-300 focus:border-indigo-500 focus:ring-indigo-500 bg-white"
          />
          <Button 
            onClick={sendMessage} 
            disabled={!currentMessage.trim() || loading}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-6 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-slate-500 mt-2 text-center">
          Press Enter to send • Shift+Enter for new line
        </p>
      </div>
    </Card>
  )
}
