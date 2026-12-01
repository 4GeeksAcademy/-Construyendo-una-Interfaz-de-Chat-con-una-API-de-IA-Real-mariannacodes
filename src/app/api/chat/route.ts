import type { NextRequest } from 'next/server'
import type { ChatApiResponse, GroqUsage } from '@/types/chat'

interface IncomingMessage {
  role: 'user' | 'assistant'
  content: string
}

interface GroqResponse {
  choices?: Array<{ message?: { content?: string | null } }>
  model?: string
  usage?: GroqUsage
  error?: unknown
}

export const POST = async (request: NextRequest) => {
  let messages: IncomingMessage[]
  try {
    const body: unknown = await request.json()
    const candidate = (body as { messages?: unknown } | null)?.messages
    if (!Array.isArray(candidate) || candidate.length === 0) {
      return Response.json({ error: 'La conversación debe incluir al menos un mensaje.' }, { status: 400 })
    }
    messages = candidate as IncomingMessage[]
  } catch {
    return Response.json({ error: 'La petición no es válida.' }, { status: 400 })
  }

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    return Response.json({ error: 'Falta configurar la clave de la API en el servidor.' }, { status: 500 })
  }

  const startedAt = Date.now()
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL ?? 'qwen/qwen3.8-27b',
        messages,
      }),
    })
    const responseTimeMs = Date.now() - startedAt
    const data: GroqResponse = await response.json().catch(() => ({}))

    if (!response.ok) {
      console.error('Error de Groq:', response.status, data)
      const errors: Record<number, string> = {
        400: 'La petición no es válida.',
        401: 'La clave de la API no es válida.',
        429: 'Has alcanzado el límite de peticiones. Espera unos segundos e inténtalo de nuevo.',
      }
      const error = errors[response.status] ?? (response.status >= 500
        ? 'El servicio de IA no está disponible ahora mismo.'
        : 'No se pudo obtener respuesta de la IA.')
      return Response.json({ error }, { status: response.status })
    }

    const content = (data.choices?.[0]?.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
    const result: ChatApiResponse = {
      content,
      model: data.model ?? process.env.GROQ_MODEL ?? 'qwen/qwen3.8-27b',
      usage: data.usage ?? { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
      responseTimeMs,
    }
    return Response.json(result)
  } catch (error) {
    console.error('No se pudo conectar con Groq:', error)
    return Response.json({ error: 'No se pudo conectar con el servicio de IA.' }, { status: 502 })
  }
}
