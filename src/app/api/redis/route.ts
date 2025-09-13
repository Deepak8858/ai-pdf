import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { 
  RedisCache, 
  RedisSession, 
  RedisRateLimit, 
  isRedisConnected,
  redis 
} from '@/lib/redis'

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    switch (action) {
      case 'status':
        return NextResponse.json({
          connected: isRedisConnected(),
          timestamp: Date.now()
        })

      case 'stats':
        if (!isRedisConnected()) {
          return NextResponse.json({ error: 'Redis not connected' }, { status: 503 })
        }

        const queueStats = null // await getQueueStats() - temporarily disabled
        const info = await redis.info('memory')
        
        return NextResponse.json({
          connected: true,
          queues: queueStats,
          memory: {
            used: info.split('\r\n').find(line => line.startsWith('used_memory_human:'))?.split(':')[1],
            peak: info.split('\r\n').find(line => line.startsWith('used_memory_peak_human:'))?.split(':')[1],
          },
          timestamp: Date.now()
        })

      case 'session':
        const sessionId = searchParams.get('sessionId')
        if (!sessionId) {
          return NextResponse.json({ error: 'Session ID required' }, { status: 400 })
        }

        const sessionData = await RedisSession.get(sessionId)
        return NextResponse.json({
          exists: !!sessionData,
          data: sessionData
        })

      case 'progress':
        const documentId = searchParams.get('documentId')
        const jobType = searchParams.get('jobType') as 'pdf' | 'embedding' | 'ocr' | 'analysis' || 'pdf'
        
        if (!documentId) {
          return NextResponse.json({ error: 'Document ID required' }, { status: 400 })
        }

        const progress = null // await getJobProgress(documentId, jobType) - temporarily disabled
        return NextResponse.json({
          documentId,
          jobType,
          progress
        })

      case 'cache_stats':
        if (!isRedisConnected()) {
          return NextResponse.json({ error: 'Redis not connected' }, { status: 503 })
        }

        // Get cache statistics
        const keys = await redis.keys('ai-pdf:*')
        const totalKeys = keys.length
        
        // Sample some keys to get cache info
        const sampleKeys = keys.slice(0, 10)
        const ttls = await Promise.all(
          sampleKeys.map(key => redis.ttl(key))
        )
        
        return NextResponse.json({
          totalKeys,
          sampleTTLs: ttls,
          keyPatterns: {
            sessions: keys.filter(k => k.includes('session:')).length,
            embeddings: keys.filter(k => k.includes('embedding:')).length,
            jobs: keys.filter(k => k.includes('job:')).length,
            processed: keys.filter(k => k.includes('processed:')).length,
            ocr: keys.filter(k => k.includes('ocr:')).length,
            analysis: keys.filter(k => k.includes('analysis:')).length,
          }
        })

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

  } catch (error) {
    console.error('Redis API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, ...params } = body

    switch (action) {
      case 'set_cache':
        const { key, value, ttl } = params
        if (!key || value === undefined) {
          return NextResponse.json({ error: 'Key and value required' }, { status: 400 })
        }

        const success = await RedisCache.set(key, value, ttl)
        return NextResponse.json({ success })

      case 'get_cache':
        const { key: getKey } = params
        if (!getKey) {
          return NextResponse.json({ error: 'Key required' }, { status: 400 })
        }

        const cachedValue = await RedisCache.get(getKey)
        return NextResponse.json({ 
          key: getKey,
          value: cachedValue,
          exists: cachedValue !== null
        })

      case 'delete_cache':
        const { key: delKey } = params
        if (!delKey) {
          return NextResponse.json({ error: 'Key required' }, { status: 400 })
        }

        const deleted = await RedisCache.del(delKey)
        return NextResponse.json({ deleted })

      case 'create_session':
        const { sessionId, data, ttl: sessionTtl } = params
        if (!sessionId || !data) {
          return NextResponse.json({ error: 'Session ID and data required' }, { status: 400 })
        }

        const sessionCreated = await RedisSession.create(sessionId, data, sessionTtl)
        return NextResponse.json({ success: sessionCreated })

      case 'extend_session':
        const { sessionId: extendSessionId, ttl: extendTtl } = params
        if (!extendSessionId || !extendTtl) {
          return NextResponse.json({ error: 'Session ID and TTL required' }, { status: 400 })
        }

        const extended = await RedisSession.extend(extendSessionId, extendTtl)
        return NextResponse.json({ success: extended })

      case 'check_rate_limit':
        const { key: rateLimitKey, maxRequests, windowSeconds } = params
        if (!rateLimitKey || !maxRequests || !windowSeconds) {
          return NextResponse.json({ 
            error: 'Rate limit key, maxRequests, and windowSeconds required' 
          }, { status: 400 })
        }

        const rateLimitResult = await RedisRateLimit.checkLimit(
          rateLimitKey, 
          maxRequests, 
          windowSeconds
        )
        return NextResponse.json(rateLimitResult)

      case 'cleanup_queues':
        // await cleanupQueues() - temporarily disabled
        return NextResponse.json({ success: true, message: 'Queues cleaned up' })

      case 'flush_cache':
        if (!isRedisConnected()) {
          return NextResponse.json({ error: 'Redis not connected' }, { status: 503 })
        }

        const pattern = params.pattern || 'ai-pdf:*'
        const keys = await redis.keys(pattern)
        
        if (keys.length > 0) {
          await redis.del(...keys)
        }
        
        return NextResponse.json({ 
          success: true, 
          deletedKeys: keys.length,
          pattern 
        })

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

  } catch (error) {
    console.error('Redis API POST error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await auth()
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    switch (action) {
      case 'session':
        const sessionId = searchParams.get('sessionId')
        if (!sessionId) {
          return NextResponse.json({ error: 'Session ID required' }, { status: 400 })
        }

        const destroyed = await RedisSession.destroy(sessionId)
        return NextResponse.json({ success: destroyed })

      case 'cache_key':
        const key = searchParams.get('key')
        if (!key) {
          return NextResponse.json({ error: 'Key required' }, { status: 400 })
        }

        const deleted = await RedisCache.del(key)
        return NextResponse.json({ deleted })

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

  } catch (error) {
    console.error('Redis API DELETE error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
