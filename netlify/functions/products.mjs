import { getStore } from '@netlify/blobs'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  const store = getStore('app-data')

  if (req.method === 'GET') {
    try {
      const data = await store.get('products', { type: 'json' })
      return Response.json({ products: data || [] }, { headers: corsHeaders })
    } catch {
      return Response.json({ products: [] }, { headers: corsHeaders })
    }
  }

  if (req.method === 'PUT') {
    try {
      const body = await req.json()
      await store.setJSON('products', body.products)
      return Response.json({ ok: true }, { headers: corsHeaders })
    } catch {
      return Response.json({ error: 'Failed to save' }, { status: 500, headers: corsHeaders })
    }
  }

  return new Response('Method not allowed', { status: 405, headers: corsHeaders })
}

export const config = { path: '/api/products' }
