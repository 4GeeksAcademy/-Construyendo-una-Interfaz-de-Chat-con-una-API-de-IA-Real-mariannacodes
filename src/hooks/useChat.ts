'use client'

import { useEffect, useState } from 'react'
import type { ChatApiResponse, ChatMessage, ResponseMetrics, SessionUsage } from '@/types/chat'

const STORAGE_KEY = 'habla-con-la-maquina:session'

interface SavedSession {
  messages: ChatMessage[]
  usage: SessionUsage
  lastMetrics: ResponseMetrics | null
}

interface ChatState {
  messages: ChatMessage[]
  input: string
  isLoading: boolean
  error: string | null
  usage: SessionUsage
  lastMetrics: ResponseMetrics | null
  hasLoaded: boolean
  setInput: (input: string) => void
  setError: (error: string | null) => void
  sendMessage: () => Promise<void>
  clearConversation: () => void
}

const emptyUsage = (): SessionUsage => ({ promptTokens: 0, completionTokens: 0, totalTokens: 0 })

export const useChat = (): ChatState => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [usage, setUsage] = useState<SessionUsage>(emptyUsage)
  const [lastMetrics, setLastMetrics] = useState<ResponseMetrics | null>(null)
  const [hasLoaded, setHasLoaded] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const session = JSON.parse(saved) as Partial<SavedSession>
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage solo existe en el navegador tras el montaje; el enunciado exige cargarlo con useEffect.
        if (Array.isArray(session.messages)) setMessages(session.messages)
        if (session.usage) setUsage(session.usage)
        if (session.lastMetrics) setLastMetrics(session.lastMetrics)
      }
    } catch {
      // Una sesión corrupta o inaccesible se ignora.
    }
    setHasLoaded(true)
  }, [])

  useEffect(() => {
    if (!hasLoaded) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, usage, lastMetrics } satisfies SavedSession))
    } catch {
      // La conversación sigue funcionando aunque el almacenamiento no esté disponible.
    }
  }, [messages, usage, lastMetrics, hasLoaded])

  const sendMessage = async () => {
    const content = input.trim()
    if (!content || isLoading) return

    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    setError(null)
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.map(({ role, content: messageContent }) => ({ role, content: messageContent })) }),
      })
      const data = await response.json() as ChatApiResponse & { error?: string }
      if (!response.ok) {
        setError(data.error ?? 'Ha ocurrido un error inesperado.')
        return
      }

      setMessages([...nextMessages, { id: crypto.randomUUID(), role: 'assistant', content: data.content }])
      setUsage((previous) => ({
        promptTokens: previous.promptTokens + data.usage.prompt_tokens,
        completionTokens: previous.completionTokens + data.usage.completion_tokens,
        totalTokens: previous.totalTokens + data.usage.total_tokens,
      }))
      const completionTime = data.usage.completion_time ?? 0
      setLastMetrics({
        model: data.model,
        responseTimeSeconds: Math.round((data.responseTimeMs / 1000) * 100) / 100,
        tokensPerSecond: completionTime > 0
          ? Math.round((data.usage.completion_tokens / completionTime) * 10) / 10
          : 0,
      })
    } catch {
      setError('No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setIsLoading(false)
    }
  }

  const clearConversation = () => {
    setMessages([])
    setUsage(emptyUsage())
    setLastMetrics(null)
    setError(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // No hay nada más que limpiar si localStorage no está disponible.
    }
  }

  return { messages, input, isLoading, error, usage, lastMetrics, hasLoaded, setInput, setError, sendMessage, clearConversation }
}
