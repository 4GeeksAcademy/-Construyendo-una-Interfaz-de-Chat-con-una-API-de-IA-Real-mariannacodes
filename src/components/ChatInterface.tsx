'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'

type Role = 'user' | 'assistant'

interface Message {
  id: string
  role: Role
  content: string
}

interface UsageStats {
  promptTokens: number
  completionTokens: number
  lastResponseSeconds: number | null
}

const MODEL_NAME = 'gpt-4o-mini'

const INITIAL_MESSAGES: Message[] = [
  {
    id: 'm1',
    role: 'user',
    content: '¿Qué es un token en un modelo de lenguaje?',
  },
  {
    id: 'm2',
    role: 'assistant',
    content:
      'Un token es un fragmento de texto (una palabra, parte de una palabra o un signo) que el modelo procesa. En español, 100 tokens equivalen aproximadamente a 75 palabras.',
  },
]

const INITIAL_USAGE: UsageStats = {
  promptTokens: 42,
  completionTokens: 58,
  lastResponseSeconds: 1.24,
}

const SAMPLE_REPLIES = [
  '¡Buena pregunta! Esta es una respuesta de ejemplo generada sin llamar a ninguna API. Aquí verías la contestación real del modelo.',
  'Estoy funcionando en modo demostración 🧪. Mis respuestas son estáticas, pero la interfaz se comporta como un chat real.',
  'Interesante. Si conectaras una API real, este mensaje vendría del modelo y las estadísticas de la barra lateral se actualizarían con datos reales.',
]

const estimateTokens = (text: string) => Math.max(1, Math.ceil(text.length / 4))

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [usage, setUsage] = useState<UsageStats>(INITIAL_USAGE)
  const [isStatsOpen, setIsStatsOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const replyIndex = useRef(0)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isLoading])

  const canSend = input.trim().length > 0 && !isLoading
  const totalTokens = usage.promptTokens + usage.completionTokens
  const tokensPerSecond =
    usage.lastResponseSeconds && usage.lastResponseSeconds > 0
      ? (usage.completionTokens / usage.lastResponseSeconds).toFixed(1)
      : '—'

  function sendMessage() {
    const text = input.trim()
    if (!text || isLoading) return

    setError(null)
    setInput('')
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'user', content: text }])
    setIsLoading(true)

    const startedAt = performance.now()
    const delay = 900 + Math.random() * 900

    window.setTimeout(() => {
      const elapsed = (performance.now() - startedAt) / 1000
      setIsLoading(false)

      if (/error/i.test(text)) {
        setError('Error 429: Has superado el límite de solicitudes. Inténtalo de nuevo en unos segundos.')
        return
      }

      const reply = SAMPLE_REPLIES[replyIndex.current % SAMPLE_REPLIES.length]
      replyIndex.current += 1

      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'assistant', content: reply }])
      setUsage((prev) => ({
        promptTokens: prev.promptTokens + estimateTokens(text),
        completionTokens: prev.completionTokens + estimateTokens(reply),
        lastResponseSeconds: elapsed,
      }))
    }, delay)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    sendMessage()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  function clearConversation() {
    setMessages([])
    setError(null)
    setUsage({ promptTokens: 0, completionTokens: 0, lastResponseSeconds: null })
  }

  const statCards = [
    { label: 'Tokens de prompt', value: usage.promptTokens.toLocaleString('es-ES'), icon: '📝' },
    { label: 'Tokens de completado', value: usage.completionTokens.toLocaleString('es-ES'), icon: '✍️' },
    { label: 'Total de tokens', value: totalTokens.toLocaleString('es-ES'), icon: '🧮' },
    { label: 'Modelo', value: MODEL_NAME, icon: '🧠' },
    {
      label: 'Última respuesta (s)',
      value: usage.lastResponseSeconds !== null ? usage.lastResponseSeconds.toFixed(2) : '—',
      icon: '⏱️',
    },
    { label: 'Velocidad (tokens/s)', value: tokensPerSecond, icon: '⚡' },
  ]

  return (
    <div className="flex h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="text-balance text-lg font-semibold sm:text-xl">
            Habla con la Máquina <span aria-hidden="true">🤖</span>
          </h1>
          <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-medium text-blue-700">
            {MODEL_NAME}
          </span>
        </div>
        <button
          type="button"
          onClick={clearConversation}
          disabled={messages.length === 0 && !error}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">🗑️</span>
          Borrar conversación
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside
          aria-labelledby="usage-title"
          className="border-b border-slate-200 bg-white lg:order-last lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-l"
        >
          <button
            type="button"
            onClick={() => setIsStatsOpen((open) => !open)}
            aria-expanded={isStatsOpen}
            aria-controls="usage-stats"
            className="flex w-full items-center justify-between px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 lg:pointer-events-none lg:px-5 lg:pt-5"
          >
            <span id="usage-title" className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              <span aria-hidden="true">📊 </span>Uso de la sesión
            </span>
            <span className="flex items-center gap-2 text-sm text-slate-500 lg:hidden">
              <span className="font-mono">{totalTokens.toLocaleString('es-ES')} tokens</span>
              <span aria-hidden="true" className={`transition-transform ${isStatsOpen ? 'rotate-180' : ''}`}>
                🔽
              </span>
            </span>
          </button>
          <dl
            id="usage-stats"
            className={`${isStatsOpen ? 'grid' : 'hidden'} grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-3 lg:grid lg:grid-cols-1 lg:gap-3 lg:px-5 lg:pb-5`}
          >
            {statCards.map((card) => (
              <div key={card.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span aria-hidden="true">{card.icon}</span>
                  {card.label}
                </dt>
                <dd className="mt-1 truncate font-mono text-lg font-semibold text-slate-900">{card.value}</dd>
              </div>
            ))}
          </dl>
        </aside>

        <main className="flex min-h-0 flex-1 flex-col">
          <section
            aria-label="Historial de mensajes"
            aria-live="polite"
            className="flex-1 overflow-y-auto px-4 py-6 sm:px-6"
          >
            <div className="mx-auto flex max-w-3xl flex-col gap-4">
              {messages.length === 0 && !isLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                  <span className="text-5xl" aria-hidden="true">
                    👋
                  </span>
                  <h2 className="text-xl font-semibold">¡Bienvenido!</h2>
                  <p className="max-w-sm text-pretty leading-relaxed text-slate-500">
                    Escribe tu primera pregunta abajo para empezar a hablar con la máquina. Prueba a escribir
                    &quot;error&quot; para ver cómo se muestra un fallo de la API.
                  </p>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.role === 'assistant' && (
                      <span aria-hidden="true" className="mb-1 text-xl">
                        🤖
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 leading-relaxed sm:max-w-[75%] ${
                        message.role === 'user'
                          ? 'rounded-br-sm bg-blue-600 text-white'
                          : 'rounded-bl-sm bg-slate-200 text-slate-900'
                      }`}
                    >
                      <span className="sr-only">{message.role === 'user' ? 'Tú: ' : 'IA: '}</span>
                      {message.content}
                    </div>
                  </div>
                ))
              )}

              {isLoading && (
                <div className="flex items-end gap-2" role="status">
                  <span aria-hidden="true" className="mb-1 text-xl">
                    🤖
                  </span>
                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-slate-200 px-4 py-3 text-slate-600">
                    <span>Pensando…</span>
                    <span className="flex gap-1" aria-hidden="true">
                      <span className="size-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.3s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.15s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-slate-500" />
                    </span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          </section>

          <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
            <div className="mx-auto flex max-w-3xl flex-col gap-3">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
                >
                  <span aria-hidden="true">⚠️</span>
                  <p className="flex-1">{error}</p>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className="rounded px-1 text-red-700 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                    aria-label="Cerrar aviso de error"
                  >
                    ✕
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex items-end gap-2">
                <label htmlFor="chat-input" className="sr-only">
                  Escribe tu mensaje
                </label>
                <textarea
                  id="chat-input"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Escribe un mensaje…"
                  rows={2}
                  className="max-h-40 min-h-[2.75rem] flex-1 resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base leading-relaxed placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
                <button
                  type="submit"
                  disabled={!canSend}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-4 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                >
                  Enviar
                  <span aria-hidden="true">📨</span>
                </button>
              </form>
              <p className="text-xs text-slate-400">
                <kbd className="font-sans">Enter</kbd> para enviar · <kbd className="font-sans">Shift + Enter</kbd>{' '}
                para salto de línea
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
