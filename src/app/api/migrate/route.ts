import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'
import { fileExists } from '@/lib/storage'
import { clerkIdToUuid } from '@/lib/user-management'

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Convert Clerk user ID to UUID for database (same as documents API)
    const dbUserId = clerkIdToUuid(userId)

    console.log('🔄 Migrating documents for user:', userId, '-> DB ID:', dbUserId)

    // Get all documents for this user
    const { data: documents, error: fetchError } = await supabaseAdmin
      .from('documents')
      .select('*')
      .eq('user_id', dbUserId)

    if (fetchError) {
      console.error('Failed to fetch documents:', fetchError)
      return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 })
    }

    let migratedCount = 0
    let failedCount = 0
    let successCount = 0
    let reprocessedCount = 0

    for (const document of documents || []) {
      console.log(`Checking document: ${document.file_name} (${document.id})`)
      
      // Check if file exists in current storage
      const exists = await fileExists(document.file_key)
      
      if (!exists) {
        console.log(`❌ File not found for ${document.file_name}, marking as FAILED`)
        
        // Mark as failed since file doesn't exist
        await supabaseAdmin
          .from('documents')
          .update({ upload_status: 'FAILED' })
          .eq('id', document.id)
        
        failedCount++
      } else if (document.upload_status === 'PENDING') {
        console.log(`✅ File exists for ${document.file_name}, keeping as PENDING for processing`)
        migratedCount++
      } else if (document.upload_status === 'SUCCESS') {
        // Check if successful documents contain placeholder content
        console.log(`🔍 Checking if ${document.file_name} has placeholder content...`)
        
        // Get document pages to check for placeholder content
        const { data: pages, error: pagesError } = await supabaseAdmin
          .from('document_chunks')
          .select('content')
          .eq('document_id', document.id)
          .limit(5) // Check first few pages
        
        console.log(`🔍 Pages query result for ${document.file_name}:`, { 
          pages: pages?.length || 0, 
          error: pagesError,
          content: pages?.[0]?.content?.substring(0, 100) + '...' 
        })
        
        if (!pagesError && pages && pages.length > 0) {
          // Check if any page contains placeholder text
          const hasPlaceholder = pages.some(page => 
            page.content && (
              page.content.toLowerCase().includes('placeholder implementation') ||
              page.content.toLowerCase().includes('testing a processing pipeline') ||
              page.content.toLowerCase().includes('placeholder content') ||
              page.content.trim() === 'This is a placeholder implementation for testing a processing pipeline.'
            )
          )
          
          if (hasPlaceholder) {
            console.log(`🔄 Found placeholder content in ${document.file_name}, triggering immediate reprocessing`)
            
            // Delete existing placeholder chunks
            await supabaseAdmin
              .from('document_chunks')
              .delete()
              .eq('document_id', document.id)
              
            // Mark as pending for reprocessing
            await supabaseAdmin
              .from('documents')
              .update({ 
                upload_status: 'PENDING',
                processed_at: null 
              })
              .eq('id', document.id)
              
            // Trigger immediate reprocessing via API call
            try {
              const processResponse = await fetch(`${request.url.replace('/migrate', '/process')}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': request.headers.get('Authorization') || '',
                },
                body: JSON.stringify({ documentId: document.id })
              })
              
              if (processResponse.ok) {
                console.log(`✅ Successfully triggered reprocessing for ${document.file_name}`)
                reprocessedCount++
              } else {
                const errorText = await processResponse.text()
                console.error(`❌ Failed to trigger reprocessing for ${document.file_name}:`, errorText)
              }
            } catch (processError) {
              console.error(`❌ Error triggering reprocessing for ${document.file_name}:`, processError)
            }
          } else {
            console.log(`✅ Document ${document.file_name} has valid content`)
            successCount++
          }
        } else {
          console.log(`✅ Document ${document.file_name} is already processed (no pages to check)`)
          successCount++
        }
      } else {
        console.log(`✅ Document ${document.file_name} is already processed`)
        successCount++
      }
    }

    console.log(`Migration complete: ${migratedCount} migrated, ${failedCount} failed, ${successCount} already processed, ${reprocessedCount} marked for reprocessing`)

    return NextResponse.json({
      success: true,
      message: 'Migration completed successfully',
      results: {
        total: documents?.length || 0,
        migrated: migratedCount,
        failed: failedCount,
        success: successCount,
        reprocessed: reprocessedCount
      }
    })

  } catch (error) {
    console.error('Migration error:', error)
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    return NextResponse.json({ 
      error: process.env.NODE_ENV === 'development' 
        ? `Migration failed: ${errorMessage}` 
        : 'Migration failed'
    }, { status: 500 })
  }
}
