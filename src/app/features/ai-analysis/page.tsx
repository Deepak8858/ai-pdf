import { EnhancedNavbar } from '@/components/enhanced-navbar'
import { Zap, Brain, BarChart3 } from 'lucide-react'

export default function AIAnalysisPage() {
  return (
    <div className="min-h-screen bg-background">
      <EnhancedNavbar />
      
      <main className="pt-20 pb-16">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-6">
              <Zap className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-4xl lg:text-6xl font-bold text-foreground mb-6">
              AI Document Analysis
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Advanced AI-powered document understanding and insights that revolutionize how you work with PDFs.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mt-16">
            <div className="bg-card border border-border rounded-xl p-8">
              <Brain className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Intelligent Understanding</h3>
              <p className="text-muted-foreground">
                Our AI doesn't just read your documents—it understands context, relationships, and meaning.
              </p>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8">
              <BarChart3 className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Deep Insights</h3>
              <p className="text-muted-foreground">
                Extract key insights, patterns, and actionable intelligence from your document collections.
              </p>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8">
              <Zap className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Lightning Fast</h3>
              <p className="text-muted-foreground">
                Process thousands of documents in seconds with our advanced AI infrastructure.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
