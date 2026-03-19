// Server-Sent Events for OBS Overlay
// This is the endpoint that the OBS Browser Source connects to

import { NextRequest } from "next/server"

// Store connected clients
const clients = new Set<ReadableStreamDefaultController>()

// Store pending commands
let pendingCommands: Array<{
  type: string
  payload?: Record<string, unknown>
  timestamp: number
}> = []

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder()
  
  const stream = new ReadableStream({
    start(controller) {
      clients.add(controller)
      
      // Send initial connection message
      const connectMsg = `data: ${JSON.stringify({ type: "connected", timestamp: Date.now() })}\n\n`
      controller.enqueue(encoder.encode(connectMsg))

      // Send any pending commands
      pendingCommands.forEach(cmd => {
        const msg = `data: ${JSON.stringify({ type: "command", command: cmd })}\n\n`
        controller.enqueue(encoder.encode(msg))
      })
      pendingCommands = []

      // Keep-alive ping every 30 seconds
      const pingInterval = setInterval(() => {
        try {
          const pingMsg = `data: ${JSON.stringify({ type: "ping", timestamp: Date.now() })}\n\n`
          controller.enqueue(encoder.encode(pingMsg))
        } catch {
          clearInterval(pingInterval)
          clients.delete(controller)
        }
      }, 30000)

      // Cleanup on close
      request.signal.addEventListener("abort", () => {
        clearInterval(pingInterval)
        clients.delete(controller)
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}

// Export for use by send endpoint
export function broadcastToOverlay(command: {
  type: string
  payload?: Record<string, unknown>
}) {
  const encoder = new TextEncoder()
  const message = `data: ${JSON.stringify({ type: "command", command })}\n\n`
  
  clients.forEach(controller => {
    try {
      controller.enqueue(encoder.encode(message))
    } catch {
      clients.delete(controller)
    }
  })

  // If no clients connected, store command for later
  if (clients.size === 0) {
    pendingCommands.push({ ...command, timestamp: Date.now() })
    // Keep only last 10 commands
    if (pendingCommands.length > 10) {
      pendingCommands = pendingCommands.slice(-10)
    }
  }

  return clients.size
}
