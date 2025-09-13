import { NextRequest, NextResponse } from 'next/server'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await context.params
    const decodedKey = decodeURIComponent(key)
    
    // Construct file path for local storage
    const uploadsDir = join(process.cwd(), 'uploads')
    const filePath = join(uploadsDir, decodedKey.replace('/', '-'))
    
    if (!existsSync(filePath)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }
    
    const fileBuffer = readFileSync(filePath)
    
    // Extract filename for download
    const filename = decodedKey.split('/').pop() || 'download.pdf'
    
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': fileBuffer.length.toString(),
      },
    })
  } catch (error) {
    console.error('Download error:', error)
    return NextResponse.json({ error: 'Download failed' }, { status: 500 })
  }
}
