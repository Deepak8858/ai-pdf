import { EnhancedNavbar } from '@/components/enhanced-navbar'
import { FileText, Eye, Cpu } from 'lucide-react'

export default function OCRPage() {
  return (
    <div className="min-h-screen bg-background">
      <EnhancedNavbar />
      
      <main className="pt-20 pb-16">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-6">
              <FileText className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-4xl lg:text-6xl font-bold text-foreground mb-6">
              OCR Technology
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              State-of-the-art Optical Character Recognition that converts any scanned document to searchable, editable text with 99.9% accuracy.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mt-16">
            <div className="bg-card border border-border rounded-xl p-8">
              <Eye className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Advanced Recognition</h3>
              <p className="text-muted-foreground">
                Recognizes text in multiple fonts, languages, and even handwritten content with incredible precision.
              </p>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8">
              <Cpu className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Machine Learning</h3>
              <p className="text-muted-foreground">
                Continuously improving accuracy through advanced machine learning algorithms and neural networks.
              </p>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8">
              <FileText className="h-8 w-8 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-3">Format Preservation</h3>
              <p className="text-muted-foreground">
                Maintains document structure, formatting, and layout while making everything searchable and editable.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
