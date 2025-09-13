import { clerkIdToUuid } from '../src/lib/user-management'

// Test the UUID conversion function
const testClerkId = "user_31RyO5rfxnQJatMA3Uss0NjrMmy"
const uuid = clerkIdToUuid(testClerkId)

console.log('Original Clerk ID:', testClerkId)
console.log('Converted UUID:', uuid)

// Verify it's a valid UUID format
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
console.log('Is valid UUID v4 format:', uuidRegex.test(uuid))

// Test that the same input always produces the same output (deterministic)
const uuid2 = clerkIdToUuid(testClerkId)
console.log('Is deterministic:', uuid === uuid2)

// Test with different inputs
const testClerkId2 = "user_12345678901234567890123456"
const uuid3 = clerkIdToUuid(testClerkId2)
console.log('Different input produces different UUID:', uuid !== uuid3)
