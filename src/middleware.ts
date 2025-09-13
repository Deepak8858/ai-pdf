import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

// Define protected routes
const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/api/upload',
  '/api/documents(.*)',
  '/api/ai(.*)',
])

// Define public routes that should redirect authenticated users
const isPublicRoute = createRouteMatcher([
  '/',
  '/auth/sign-in(.*)',
  '/auth/sign-up(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth()
  const { pathname } = req.nextUrl

  // If user is authenticated and trying to access auth pages, redirect to dashboard
  if (userId && (pathname.startsWith('/auth/sign-in') || pathname.startsWith('/auth/sign-up'))) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  // If user is not authenticated and trying to access protected routes
  // TEMPORARY: Allow dashboard and API access for testing purposes
  if (!userId && isProtectedRoute(req) && !pathname.startsWith('/dashboard') && !pathname.startsWith('/api/')) {
    return NextResponse.redirect(new URL('/auth/sign-in', req.url))
  }

  // For API routes, return 401 if not authenticated
  // TEMPORARY: Allow ALL API access for testing purposes
  // if (!userId && pathname.startsWith('/api/') && !pathname.startsWith('/api/webhook')) {
  //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  // }

  return NextResponse.next()
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
