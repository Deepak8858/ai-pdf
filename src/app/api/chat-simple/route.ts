import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    console.log('💬 Chat API route called')
    
    const body = await request.json()
    console.log('📨 Request body:', body)
    
    // Simple response for testing
    return NextResponse.json({ 
      message: 'Hello! This is a test response from the chat API.',
      timestamp: new Date().toISOString(),
      status: 'success'
    })
    
  } catch (error) {
    console.error('❌ Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error', message: 'Something went wrong' },
      { status: 500 }
    )
  }
}
