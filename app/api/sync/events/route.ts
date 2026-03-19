// Server-Sent Events endpoint for real-time sync between Desktop and Nest Hub

// Store connected clients (in production, use Redis or similar)
const clients = new Map<string, ReadableStreamDefaultController>()

// Message queue for broadcasting (in production, use Redis Pub/Sub)
const messageQueue: Array<{ clientId: string; message: any; timestamp: number }> = []

export async function GET(request: Request) {
  const url = new URL(request.url)
  const clientId = url.searchParams.get("clientId") || `anon-${Date.now()}`
  const clientType = url.searchParams.get("type") || "desktop"

  console.log(`[SSE] Client connected: ${clientId} (${clientType})`)

  const stream = new ReadableStream({
    start(controller) {
      // Register client
      clients.set(clientId, controller)

      // Send initial connection message
      const connectMsg = JSON.stringify({
        type: "connected",
        data: { clientId, clientType, connectedClients: clients.size },
        timestamp: Date.now(),
        source: "server",
      })
      controller.enqueue(`data: ${connectMsg}\n\n`)

      // Send heartbeat every 30 seconds
      const heartbeatInterval = setInterval(() => {
        try {
          const heartbeat = JSON.stringify({
            type: "heartbeat",
            data: { connectedClients: clients.size },
            timestamp: Date.now(),
            source: "server",
          })
          controller.enqueue(`data: ${heartbeat}\n\n`)
        } catch {
          clearInterval(heartbeatInterval)
        }
      }, 30000)

      // Check for new messages every 100ms
      const pollInterval = setInterval(() => {
        const now = Date.now()
        const recentMessages = messageQueue.filter(
          (m) => m.clientId !== clientId && now - m.timestamp < 5000
        )
        
        for (const { message } of recentMessages) {
          try {
            controller.enqueue(`data: ${JSON.stringify(message)}\n\n`)
          } catch {
            clearInterval(pollInterval)
            clearInterval(heartbeatInterval)
          }
        }

        // Clean old messages
        while (messageQueue.length > 0 && Date.now() - messageQueue[0].timestamp > 10000) {
          messageQueue.shift()
        }
      }, 100)

      // Cleanup on close
      request.signal.addEventListener("abort", () => {
        console.log(`[SSE] Client disconnected: ${clientId}`)
        clients.delete(clientId)
        clearInterval(heartbeatInterval)
        clearInterval(pollInterval)
      })
    },
    cancel() {
      clients.delete(clientId)
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}

// Export clients and messageQueue for broadcast endpoint
export { clients, messageQueue }
