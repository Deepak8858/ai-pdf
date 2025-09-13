import { EnhancedNavbar } from '@/components/enhanced-navbar'
import { Book, Code, FileText, Zap } from 'lucide-react'

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-background">
      <EnhancedNavbar />
      
      <main className="pt-20 pb-16">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-6">
              <Book className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-4xl lg:text-6xl font-bold text-foreground mb-6">
              Documentation
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Complete guides, API references, and tutorials to help you get the most out of AI PDF.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mt-16">
            <div className="bg-card border border-border rounded-xl p-8 hover:shadow-lg transition-shadow">
              <Zap className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Quick Start</h3>
              <p className="text-muted-foreground mb-4">
                Get up and running with AI PDF in less than 5 minutes.
              </p>
              <a href="#" className="text-primary hover:underline">Read Guide →</a>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8 hover:shadow-lg transition-shadow">
              <Code className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">API Reference</h3>
              <p className="text-muted-foreground mb-4">
                Complete API documentation with examples and code samples.
              </p>
              <a href="#" className="text-primary hover:underline">View API →</a>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8 hover:shadow-lg transition-shadow">
              <FileText className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Tutorials</h3>
              <p className="text-muted-foreground mb-4">
                Step-by-step tutorials for common use cases and integrations.
              </p>
              <a href="#" className="text-primary hover:underline">Browse Tutorials →</a>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
