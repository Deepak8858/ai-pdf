import Redis from 'ioredis'
import { Queue, Worker, QueueEvents } from 'bullmq'

// Redis connection configuration
const redisConfig = {
  host: process.env.REDIS_URL ? new URL(process.env.REDIS_URL).hostname : 'localhost',
  port: process.env.REDIS_URL ? parseInt(new URL(process.env.REDIS_URL).port) : 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: 3,
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  lazyConnect: true,
  // Connection timeout
  connectTimeout: 60000,
  commandTimeout: 5000,
  // Keep alive
  keepAlive: 30000,
}

// Primary Redis client
export const redis = new Redis(redisConfig)

// Separate Redis client for BullMQ
export const redisConnection = new Redis(redisConfig)

// Redis connection status
let isConnected = false

// Initialize Redis connection
export async function initializeRedis(): Promise<boolean> {
  try {
    console.log('🔗 Connecting to Redis...')
    await redis.ping()
    await redisConnection.ping()
    isConnected = true
    console.log('✅ Redis connected successfully')
    return true
  } catch (error) {
    console.error('❌ Redis connection failed:', error)
    isConnected = false
    return false
  }
}

// Check Redis connection status
export function isRedisConnected(): boolean {
  return isConnected
}

// Graceful shutdown
export async function closeRedis(): Promise<void> {
  try {
    await redis.quit()
    await redisConnection.quit()
    console.log('🔌 Redis connections closed')
  } catch (error) {
    console.error('Error closing Redis connections:', error)
  }
}

// Cache helper functions
export class RedisCache {
  private static prefix = 'ai-pdf:'

  static async get<T>(key: string): Promise<T | null> {
    if (!isConnected) return null
    
    try {
      const value = await redis.get(`${this.prefix}${key}`)
      return value ? JSON.parse(value) : null
    } catch (error) {
      console.error('Redis get error:', error)
      return null
    }
  }

  static async set(key: string, value: any, ttlSeconds?: number): Promise<boolean> {
    if (!isConnected) return false
    
    try {
      const serialized = JSON.stringify(value)
      if (ttlSeconds) {
        await redis.setex(`${this.prefix}${key}`, ttlSeconds, serialized)
      } else {
        await redis.set(`${this.prefix}${key}`, serialized)
      }
      return true
    } catch (error) {
      console.error('Redis set error:', error)
      return false
    }
  }

  static async del(key: string): Promise<boolean> {
    if (!isConnected) return false
    
    try {
      await redis.del(`${this.prefix}${key}`)
      return true
    } catch (error) {
      console.error('Redis del error:', error)
      return false
    }
  }

  static async exists(key: string): Promise<boolean> {
    if (!isConnected) return false
    
    try {
      const result = await redis.exists(`${this.prefix}${key}`)
      return result === 1
    } catch (error) {
      console.error('Redis exists error:', error)
      return false
    }
  }

  static async increment(key: string, by: number = 1): Promise<number> {
    if (!isConnected) return 0
    
    try {
      return await redis.incrby(`${this.prefix}${key}`, by)
    } catch (error) {
      console.error('Redis increment error:', error)
      return 0
    }
  }

  static async expire(key: string, ttlSeconds: number): Promise<boolean> {
    if (!isConnected) return false
    
    try {
      await redis.expire(`${this.prefix}${key}`, ttlSeconds)
      return true
    } catch (error) {
      console.error('Redis expire error:', error)
      return false
    }
  }

  // Hash operations
  static async hset(key: string, field: string, value: any): Promise<boolean> {
    if (!isConnected) return false
    
    try {
      await redis.hset(`${this.prefix}${key}`, field, JSON.stringify(value))
      return true
    } catch (error) {
      console.error('Redis hset error:', error)
      return false
    }
  }

  static async hget<T>(key: string, field: string): Promise<T | null> {
    if (!isConnected) return null
    
    try {
      const value = await redis.hget(`${this.prefix}${key}`, field)
      return value ? JSON.parse(value) : null
    } catch (error) {
      console.error('Redis hget error:', error)
      return null
    }
  }

  static async hgetall<T>(key: string): Promise<Record<string, T> | null> {
    if (!isConnected) return null
    
    try {
      const values = await redis.hgetall(`${this.prefix}${key}`)
      const parsed: Record<string, T> = {}
      
      for (const [field, value] of Object.entries(values)) {
        try {
          parsed[field] = JSON.parse(value)
        } catch {
          parsed[field] = value as T
        }
      }
      
      return parsed
    } catch (error) {
      console.error('Redis hgetall error:', error)
      return null
    }
  }

  // List operations
  static async lpush(key: string, ...values: any[]): Promise<number> {
    if (!isConnected) return 0
    
    try {
      const serialized = values.map(v => JSON.stringify(v))
      return await redis.lpush(`${this.prefix}${key}`, ...serialized)
    } catch (error) {
      console.error('Redis lpush error:', error)
      return 0
    }
  }

  static async lrange<T>(key: string, start: number = 0, stop: number = -1): Promise<T[]> {
    if (!isConnected) return []
    
    try {
      const values = await redis.lrange(`${this.prefix}${key}`, start, stop)
      return values.map(v => {
        try {
          return JSON.parse(v)
        } catch {
          return v as T
        }
      })
    } catch (error) {
      console.error('Redis lrange error:', error)
      return []
    }
  }

  // Set operations
  static async sadd(key: string, ...members: string[]): Promise<number> {
    if (!isConnected) return 0
    
    try {
      return await redis.sadd(`${this.prefix}${key}`, ...members)
    } catch (error) {
      console.error('Redis sadd error:', error)
      return 0
    }
  }

  static async smembers(key: string): Promise<string[]> {
    if (!isConnected) return []
    
    try {
      return await redis.smembers(`${this.prefix}${key}`)
    } catch (error) {
      console.error('Redis smembers error:', error)
      return []
    }
  }
}

// Session management
export class RedisSession {
  private static prefix = 'session:'

  static async create(sessionId: string, data: any, ttlSeconds: number = 86400): Promise<boolean> {
    return await RedisCache.set(`${this.prefix}${sessionId}`, data, ttlSeconds)
  }

  static async get<T>(sessionId: string): Promise<T | null> {
    return await RedisCache.get<T>(`${this.prefix}${sessionId}`)
  }

  static async update(sessionId: string, data: any, ttlSeconds?: number): Promise<boolean> {
    if (ttlSeconds) {
      return await RedisCache.set(`${this.prefix}${sessionId}`, data, ttlSeconds)
    } else {
      // Keep existing TTL
      const existing = await RedisCache.get(`${this.prefix}${sessionId}`)
      if (existing) {
        const ttl = await redis.ttl(`${RedisCache['prefix']}${this.prefix}${sessionId}`)
        return await RedisCache.set(`${this.prefix}${sessionId}`, data, ttl > 0 ? ttl : undefined)
      }
      return await RedisCache.set(`${this.prefix}${sessionId}`, data)
    }
  }

  static async destroy(sessionId: string): Promise<boolean> {
    return await RedisCache.del(`${this.prefix}${sessionId}`)
  }

  static async extend(sessionId: string, ttlSeconds: number): Promise<boolean> {
    return await RedisCache.expire(`${this.prefix}${sessionId}`, ttlSeconds)
  }
}

// Rate limiting
export class RedisRateLimit {
  private static prefix = 'rate-limit:'

  static async checkLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    if (!isConnected) {
      return { allowed: true, remaining: maxRequests, resetTime: Date.now() + windowSeconds * 1000 }
    }

    try {
      const now = Date.now()
      const window = Math.floor(now / (windowSeconds * 1000))
      const redisKey = `${this.prefix}${key}:${window}`

      const current = await redis.incr(redisKey)
      
      if (current === 1) {
        await redis.expire(redisKey, windowSeconds)
      }

      const remaining = Math.max(0, maxRequests - current)
      const resetTime = (window + 1) * windowSeconds * 1000

      return {
        allowed: current <= maxRequests,
        remaining,
        resetTime
      }
    } catch (error) {
      console.error('Redis rate limit error:', error)
      return { allowed: true, remaining: maxRequests, resetTime: Date.now() + windowSeconds * 1000 }
    }
  }
}

// Initialize Redis on module load
initializeRedis().catch(console.error)

// Graceful shutdown handling
process.on('SIGINT', closeRedis)
process.on('SIGTERM', closeRedis)
