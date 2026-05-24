import { getStore } from '@netlify/blobs'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const ALLOWED_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif']

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: corsHeaders })
  }

  try {
    const formData = await req.formData()
    const file = formData.get('image')

    if (!file || typeof file === 'string') {
      return Response.json({ error: 'No image provided' }, { status: 400, headers: corsHeaders })
    }

    const ext = file.name.split('.').pop().toLowerCase()
    if (!ALLOWED_EXTS.includes(ext)) {
      return Response.json({ error: 'File type not allowed' }, { status: 400, headers: corsHeaders })
    }

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const buffer = await file.arrayBuffer()

    const store = getStore('uploads')
    await store.set(filename, buffer)

    return Response.json(
      { url: `/api/image/${filename}` },
      { headers: corsHeaders }
    )
  } catch (err) {
    return Response.json(
      { error: err.message || 'Upload failed' },
      { status: 500, headers: corsHeaders }
    )
  }
}

export const config = { path: '/api/upload' }
