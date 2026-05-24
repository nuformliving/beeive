import { getStore } from '@netlify/blobs'

const CONTENT_TYPES = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
}

export default async (req) => {
  const url = new URL(req.url)
  // Path is /api/image/filename.ext
  const filename = url.pathname.replace('/api/image/', '')

  if (!filename) {
    return new Response('Not found', { status: 404 })
  }

  try {
    const store = getStore('uploads')
    const buffer = await store.get(filename, { type: 'arrayBuffer' })

    if (!buffer) {
      return new Response('Not found', { status: 404 })
    }

    const ext = filename.split('.').pop().toLowerCase()
    const contentType = CONTENT_TYPES[ext] || 'image/jpeg'

    return new Response(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}

export const config = { path: '/api/image/:filename' }
