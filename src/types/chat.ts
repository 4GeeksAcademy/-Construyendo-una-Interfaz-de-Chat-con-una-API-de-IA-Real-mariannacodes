export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export interface SessionUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}

export interface ResponseMetrics {
  model: string
  responseTimeSeconds: number
  tokensPerSecond: number
}

export interface GroqUsage {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  completion_time?: number
  total_time?: number
}

export interface ChatApiResponse {
  content: string
  model: string
  usage: GroqUsage
  responseTimeMs: number
}
