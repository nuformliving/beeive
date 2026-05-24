export default async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders })

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return Response.json(
      { error: 'OPENAI_API_KEY is not set in Netlify environment variables.' },
      { status: 500, headers: corsHeaders }
    )
  }

  try {
    const { imageUrl, origin } = await req.json()
    if (!imageUrl) return Response.json({ error: 'No image URL provided' }, { status: 400, headers: corsHeaders })

    const absoluteUrl = imageUrl.startsWith('http') ? imageUrl : `${origin}${imageUrl}`

    const imgRes = await fetch(absoluteUrl)
    if (!imgRes.ok) throw new Error('Could not fetch image')
    const buffer = await imgRes.arrayBuffer()
    const base64 = Buffer.from(buffer).toString('base64')
    const mediaType = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0].trim()

    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 800,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: { url: `data:${mediaType};base64,${base64}` },
              },
              {
                type: 'text',
                text: `You are a fashion copywriter for The Beeive Label — a premium Nigerian ready-to-wear brand in Lagos. The brand specialises in Bubu, Ankara prints, and contemporary Nigerian womenswear for confident women.

Analyse this product image and return ONLY a valid JSON object with exactly these fields (no markdown, no explanation):

{
  "name": "Elegant product name, 3–5 words, starting with 'The', e.g. 'The Adaeze Bubu Dress'",
  "tagline": "One elegant sentence, 10–15 words, capturing the feeling of wearing it",
  "category": "Exactly one of: Everyday, Work, Luxe",
  "description": "2–3 sentences about the piece — fabric feel, occasion, who it is for. Nigerian fashion context.",
  "details": "Fabric composition guess, care tip, and fit note — written as one flowing sentence"
}`,
              },
            ],
          },
        ],
      }),
    })

    const data = await openaiRes.json()
    if (!openaiRes.ok) throw new Error(data.error?.message || 'OpenAI API error')

    const text = data.choices?.[0]?.message?.content || ''
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('Could not parse AI response')

    const product = JSON.parse(jsonMatch[0])
    return Response.json(product, { headers: corsHeaders })
  } catch (err) {
    return Response.json({ error: err.message || 'Generation failed' }, { status: 500, headers: corsHeaders })
  }
}

export const config = { path: '/api/generate-product' }
