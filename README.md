# 🤖 Habla con la Máquina

Prototipo de interfaz de chat en **Next.js + React + TypeScript** conectado a un modelo de lenguaje real a través de la API de **Groq**, con métricas de uso de tokens visibles y persistencia de la sesión.

## 🚀 Cómo ejecutar

1. Instala las dependencias:
   ```bash
   npm install
   ```
2. Copia `.env.example` a `.env.local` y pon tu clave de Groq (https://console.groq.com/keys):
   ```
   GROQ_API_KEY=tu_clave_aqui
   GROQ_MODEL=qwen/qwen3.8-27b
   ```
3. Arranca el servidor:
   ```bash
   npm run dev
   ```
4. Abre http://localhost:3000

## ✨ Funcionalidades

- 💬 Chat con historial completo: mensajes del usuario y de la IA visualmente diferenciados.
- 🔁 **Comunicación stateless:** en cada petición se envía el historial completo de la conversación.
- ⏳ Indicador **"Pensando…"** mientras se espera la respuesta (`async/await` + `useState`).
- 🚨 **Errores controlados:** los códigos no 2xx (401, 429, 5xx…) se muestran como mensajes claros en español.
- 📊 **Panel de uso de la sesión:** tokens de prompt, de completado y total **acumulados**, a partir del objeto `usage` de Groq.
- ⚡ **Métricas extra:** nombre del modelo, tiempo de respuesta (s) y velocidad (tokens/s = `completion_tokens / completion_time`).
- 💾 **Persistencia:** la sesión se guarda en `localStorage` (cargada con `useEffect` al montar) y sobrevive a una recarga.
- 🗑️ Botón **"Borrar conversación"** que reinicia el estado y limpia `localStorage`.

## 🔐 Decisión de seguridad: la API Key nunca llega al navegador

El enunciado propone como ejemplo `NEXT_PUBLIC_GROQ_API_KEY`, pero en Next.js toda variable con el prefijo `NEXT_PUBLIC_` se incluye en el JavaScript que descarga el navegador, por lo que cualquiera podría verla.

Por eso la llamada a Groq se hace desde un **Route Handler** del servidor (`src/app/api/chat/route.ts`):

```
Navegador ──fetch──▶ /api/chat (servidor) ──fetch + Authorization: Bearer──▶ Groq
```

- La clave vive en `GROQ_API_KEY` (sin `NEXT_PUBLIC_`) y solo la lee el servidor.
- La petición a Groq usa `fetch` **sin SDK**, con las cabeceras `Authorization: Bearer <clave>` y `Content-Type: application/json` configuradas manualmente.
- `.env.local` está en `.gitignore`. En el repo solo se sube `.env.example`.

## 🤖 Modelo

El brief pedía `qwen/qwen3.6-27b`, pero ese modelo **ya no está disponible** en Groq (lo comprobé consultando `GET /openai/v1/models` con mi clave). Se usa su sucesor, **`qwen/qwen3.8-27b`**, configurable mediante la variable `GROQ_MODEL`.

## 🧩 Estructura

```
src/
├── app/
│   ├── api/chat/route.ts   → llamada a Groq con fetch (servidor)
│   └── page.tsx
├── components/             → interfaz (layout inicial generado con v0.dev)
├── hooks/useChat.ts        → estado, envío, métricas y persistencia
└── types/chat.ts           → tipos TypeScript
```

## 🛠️ Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Groq API · v0.dev (layout inicial)