"use client"

import * as React from "react"
import Link from "next/link"
import { FileText, ChevronDown, Zap, Shield, BarChart3, Users, Book, HelpCircle, Star, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import ThemeToggleButton from "@/components/ui/theme-toggle-button"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { cn } from "@/lib/utils"

const products = [
  {
    title: "AI Document Analysis",
    href: "/features/ai-analysis",
    description: "Advanced AI-powered document understanding and insights",
    icon: Zap,
  },
  {
    title: "OCR Technology",
    href: "/features/ocr",
    description: "State-of-the-art text extraction from scanned documents",
    icon: FileText,
  },
  {
    title: "Security & Compliance",
    href: "/features/security",
    description: "Enterprise-grade security with SOC 2 Type II compliance",
    icon: Shield,
  },
  {
    title: "Analytics Dashboard",
    href: "/features/analytics",
    description: "Real-time insights and detailed reporting",
    icon: BarChart3,
  },
]

const solutions = [
  {
    title: "For Legal Teams",
    href: "/solutions/legal",
    description: "Contract analysis, legal document review, and compliance",
  },
  {
    title: "For Finance",
    href: "/solutions/finance",
    description: "Invoice processing, financial report analysis",
  },
  {
    title: "For Healthcare",
    href: "/solutions/healthcare",
    description: "Medical record analysis and patient data insights",
  },
  {
    title: "For Education",
    href: "/solutions/education",
    description: "Research paper analysis and academic document processing",
  },
]

const resources = [
  {
    title: "Documentation",
    href: "/docs",
    description: "Complete API documentation and guides",
    icon: Book,
  },
  {
    title: "Support Center",
    href: "/support",
    description: "Get help and find answers",
    icon: HelpCircle,
  },
  {
    title: "Community",
    href: "/community",
    description: "Join our developer community",
    icon: Users,
  },
  {
    title: "API Reference",
    href: "/api",
    description: "Comprehensive API documentation",
    icon: FileText,
  },
]

const ListItem = React.forwardRef<
  React.ElementRef<"a">,
  React.ComponentPropsWithoutRef<"a"> & {
    title: string
    icon?: React.ComponentType<{ className?: string }>
  }
>(({ className, title, children, icon: Icon, ...props }, ref) => {
  return (
    <li>
      <NavigationMenuLink asChild>
        <a
          ref={ref}
          className={cn(
            "block select-none space-y-1 rounded-xl p-4 leading-none no-underline outline-none transition-all hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground group",
            className
          )}
          {...props}
        >
          <div className="flex items-center gap-3">
            {Icon && <Icon className="h-5 w-5 text-primary group-hover:text-accent-foreground transition-colors" />}
            <div className="text-sm font-medium leading-none">{title}</div>
          </div>
          <p className="line-clamp-2 text-sm leading-snug text-muted-foreground group-hover:text-muted-foreground/80">
            {children}
          </p>
        </a>
      </NavigationMenuLink>
    </li>
  )
})
ListItem.displayName = "ListItem"

export function EnhancedNavbar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 rounded-b-2xl shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          {/* Logo */}
          <Link href="/" className="flex items-center group">
            <div className="relative">
              <FileText className="h-8 w-8 text-primary mr-2 group-hover:scale-110 transition-transform" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
              AI PDF
            </span>
          </Link>

          {/* Navigation Menu */}
          <div className="hidden lg:flex">
            <NavigationMenu>
              <NavigationMenuList className="gap-2">
                {/* Products */}
                <NavigationMenuItem>
                  <NavigationMenuTrigger className="rounded-xl bg-background/50 hover:bg-accent/50 data-[state=open]:bg-accent/50">
                    Products
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <div className="w-[600px] p-6">
                      <div className="grid w-full grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <h4 className="text-sm font-medium leading-none text-foreground">Features</h4>
                          <ul className="space-y-2">
                            {products.map((product) => (
                              <ListItem
                                key={product.href}
                                title={product.title}
                                href={product.href}
                                icon={product.icon}
                              >
                                {product.description}
                              </ListItem>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-3">
                          <h4 className="text-sm font-medium leading-none text-foreground">Popular</h4>
                          <div className="rounded-xl bg-gradient-to-br from-primary/10 via-purple-500/10 to-pink-500/10 p-4 border border-primary/20">
                            <div className="flex items-center gap-2 mb-2">
                              <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                              <span className="text-sm font-medium">Most Popular</span>
                            </div>
                            <h5 className="font-semibold mb-1">AI Chat with Documents</h5>
                            <p className="text-sm text-muted-foreground mb-3">
                              Ask questions and get instant answers from your documents
                            </p>
                            <Button size="sm" className="w-full">
                              Try Now <ArrowRight className="ml-1 h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>

                {/* Solutions */}
                <NavigationMenuItem>
                  <NavigationMenuTrigger className="rounded-xl bg-background/50 hover:bg-accent/50 data-[state=open]:bg-accent/50">
                    Solutions
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <div className="w-[500px] p-6">
                      <div className="space-y-3">
                        <h4 className="text-sm font-medium leading-none text-foreground">By Industry</h4>
                        <ul className="grid w-full grid-cols-1 gap-2">
                          {solutions.map((solution) => (
                            <ListItem
                              key={solution.href}
                              title={solution.title}
                              href={solution.href}
                            >
                              {solution.description}
                            </ListItem>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>

                {/* Resources */}
                <NavigationMenuItem>
                  <NavigationMenuTrigger className="rounded-xl bg-background/50 hover:bg-accent/50 data-[state=open]:bg-accent/50">
                    Resources
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <div className="w-[400px] p-6">
                      <ul className="space-y-2">
                        {resources.map((resource) => (
                          <ListItem
                            key={resource.href}
                            title={resource.title}
                            href={resource.href}
                            icon={resource.icon}
                          >
                            {resource.description}
                          </ListItem>
                        ))}
                      </ul>
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>

                {/* Pricing */}
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href="/pricing" className="group inline-flex h-9 w-max items-center justify-center rounded-xl bg-background/50 px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground disabled:pointer-events-none disabled:opacity-50">
                      Pricing
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-3">
            <ThemeToggleButton variant="circle-blur" showLabel={false} />
            
            {/* Mobile Menu Button - shown on smaller screens */}
            <div className="lg:hidden">
              <Button variant="ghost" size="sm" className="rounded-xl">
                Menu
              </Button>
            </div>

            {/* Desktop Actions */}
            <div className="hidden sm:flex items-center space-x-2">
              <Link href="/auth/sign-in" aria-label="Sign in">
                <Button variant="ghost" size="sm" className="rounded-xl">
                  Sign In
                </Button>
              </Link>
              <Link href="/auth/sign-up" aria-label="Create account">
                <Button 
                  size="sm" 
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all"
                >
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
