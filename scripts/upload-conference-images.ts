#!/usr/bin/env tsx
/**
 * Upload Conference Images to Event Gallery
 *
 * This script uploads all images from conference/images/ to the EPISON Conference 2026 event gallery.
 * It handles authentication, S3 upload, and database record creation.
 */

import { readdir, readFile } from 'fs/promises'
import { join } from 'path'

const BASE_URL = 'http://localhost:3000'
const EVENT_ID = '9a1b552f-fa4d-4594-9b14-2c4e6b199220'
const IMAGES_DIR = join(process.cwd(), 'conference/images')
const S3_FOLDER = 'events/epison-2026'

// Admin credentials
const ADMIN_EMAIL = 'townsmeet@gmail.com'
const ADMIN_PASSWORD = 'Ifeoma@24'

// Configuration
const CONCURRENT_UPLOADS = 5
const MAX_RETRIES = 3

interface UploadResult {
  filename: string
  success: boolean
  url?: string
  mediaId?: string
  error?: string
}

/**
 * Authenticate and get session cookie
 */
async function authenticate(): Promise<string> {
  console.log('🔐 Authenticating...')

  const response = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Authentication failed: ${response.status} ${text}`)
  }

  // Extract session cookie
  const setCookie = response.headers.get('set-cookie')
  if (!setCookie) {
    throw new Error('No session cookie received')
  }

  console.log('✅ Authenticated successfully\n')
  return setCookie
}

/**
 * Upload a single image to S3
 */
async function uploadToS3(filePath: string, filename: string, cookie: string): Promise<string> {
  // Read file as buffer
  const fileBuffer = await readFile(filePath)

  // Create a Blob from the buffer
  const blob = new Blob([fileBuffer], { type: 'image/jpeg' })

  // Create FormData using native FormData
  const formData = new FormData()
  formData.append('file', blob, filename)
  formData.append('folder', S3_FOLDER)
  formData.append('key', filename)

  const response = await fetch(`${BASE_URL}/api/uploads`, {
    method: 'POST',
    headers: {
      Cookie: cookie,
    },
    body: formData,
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`S3 upload failed: ${response.status} ${text}`)
  }

  const result = await response.json()
  return result.url
}

/**
 * Create event media record in database
 */
async function createEventMedia(url: string, cookie: string): Promise<string> {
  const response = await fetch(`${BASE_URL}/api/admin/events/${EVENT_ID}/media`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
    },
    body: JSON.stringify({
      url,
      type: 'image',
      caption: null,
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Create media record failed: ${response.status} ${text}`)
  }

  const result = await response.json()
  return result.id
}

/**
 * Process a single image with retry logic
 */
async function processImage(
  filename: string,
  cookie: string,
  retries = MAX_RETRIES
): Promise<UploadResult> {
  const filePath = join(IMAGES_DIR, filename)

  try {
    // Upload to S3
    const url = await uploadToS3(filePath, filename, cookie)

    // Create database record
    const mediaId = await createEventMedia(url, cookie)

    return {
      filename,
      success: true,
      url,
      mediaId,
    }
  } catch (error) {
    if (retries > 0) {
      console.log(`  ⚠️  Retry ${MAX_RETRIES - retries + 1}/${MAX_RETRIES} for ${filename}`)
      await new Promise(resolve => setTimeout(resolve, 1000)) // Wait 1s before retry
      return processImage(filename, cookie, retries - 1)
    }

    return {
      filename,
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Process images in batches with concurrency control
 */
async function processBatch(images: string[], cookie: string): Promise<UploadResult[]> {
  const results: UploadResult[] = []

  for (let i = 0; i < images.length; i += CONCURRENT_UPLOADS) {
    const batch = images.slice(i, i + CONCURRENT_UPLOADS)
    const batchNum = Math.floor(i / CONCURRENT_UPLOADS) + 1
    const totalBatches = Math.ceil(images.length / CONCURRENT_UPLOADS)

    console.log(`\n📦 Processing batch ${batchNum}/${totalBatches} (${batch.length} images)`)

    const batchResults = await Promise.all(
      batch.map(async filename => {
        const result = await processImage(filename, cookie)
        const status = result.success ? '✅' : '❌'
        console.log(`  ${status} ${filename}`)
        return result
      })
    )

    results.push(...batchResults)

    // Show progress
    const completed = results.length
    const successful = results.filter(r => r.success).length
    const failed = results.filter(r => !r.success).length
    console.log(
      `  Progress: ${completed}/${images.length} | Success: ${successful} | Failed: ${failed}`
    )
  }

  return results
}

/**
 * Main execution
 */
async function main() {
  console.log('🚀 Starting Conference Image Upload')
  console.log('='.repeat(50))
  console.log(`Event ID: ${EVENT_ID}`)
  console.log(`Images Directory: ${IMAGES_DIR}`)
  console.log(`S3 Folder: ${S3_FOLDER}`)
  console.log(`Concurrent Uploads: ${CONCURRENT_UPLOADS}`)
  console.log('='.repeat(50))
  console.log()

  try {
    // Authenticate
    const cookie = await authenticate()

    // Get list of images
    console.log('📁 Reading images directory...')
    const files = await readdir(IMAGES_DIR)
    const imageFiles = files
      .filter(f => f.endsWith('.jpeg') || f.endsWith('.jpg'))
      .sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)?.[0] || '0')
        const numB = parseInt(b.match(/\d+/)?.[0] || '0')
        return numA - numB
      })

    console.log(`✅ Found ${imageFiles.length} images\n`)

    if (imageFiles.length === 0) {
      console.log('No images found. Exiting.')
      return
    }

    // Process all images
    const startTime = Date.now()
    const results = await processBatch(imageFiles, cookie)
    const endTime = Date.now()
    const duration = ((endTime - startTime) / 1000).toFixed(2)

    // Print summary
    console.log('\n' + '='.repeat(50))
    console.log('📊 UPLOAD SUMMARY')
    console.log('='.repeat(50))
    console.log(`Total images: ${results.length}`)
    console.log(`✅ Successful: ${results.filter(r => r.success).length}`)
    console.log(`❌ Failed: ${results.filter(r => !r.success).length}`)
    console.log(`⏱️  Duration: ${duration}s`)
    console.log('='.repeat(50))

    // Print failed uploads if any
    const failed = results.filter(r => !r.success)
    if (failed.length > 0) {
      console.log('\n❌ Failed Uploads:')
      failed.forEach(f => {
        console.log(`  - ${f.filename}: ${f.error}`)
      })
    }

    console.log('\n✨ Upload complete!')
  } catch (error) {
    console.error('\n❌ Fatal error:', error)
    process.exit(1)
  }
}

// Run the script
main()
