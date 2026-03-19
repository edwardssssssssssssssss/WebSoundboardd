// Broadcast endpoint for sending messages to all connected clients
import { NextResponse } from "next/server"

// Shared message queue (in production use Redis or Upstash)
const broadcastBuffer: Array<{
  id: string
  message: any
  timestamp: number
  clientSource: string
}> = []

// Track processing to prevent duplicates
const processedMessageIds = new Set<string>()

function cleanupOldMessages() {
  const now = Date.now()
  // Keep messages for 60 seconds
  while (broadcastBuffer.length > 0 && now - broadcastBuffer[0].timestamp > 60000) {
    const msg = broadcastBuffer.shift()
    if (msg) {
      processedMessageIds.delete(msg.id)
    }
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { clientId, message } = body

    if (!clientId || !message) {
      return NextResponse.json(
        { error: "Missing clientId or message" },
        { status: 400 }
      )
    }

    const messageId = `${clientId}-${message.type}-${Date.now()}`
    
    // Prevent duplicates
    if (processedMessageIds.has(messageId)) {
      return NextResponse.json({ success: true, duplicate: true, timestamp: Date.now() })
    }

    processedMessageIds.add(messageId)

    // Add to broadcast buffer with full metadata
    const broadcastMessage = {
      id: messageId,
      message: {
        ...message,
        timestamp: Date.now(),
        clientId: clientId,
      },
      timestamp: Date.now(),
      clientSource: clientId,
    }

    broadcastBuffer.push(broadcastMessage)

    // Keep only last 200 messages
    while (broadcastBuffer.length > 200) {
      const removed = broadcastBuffer.shift()
      if (removed) {
        processedMessageIds.delete(removed.id)
      }
    }

    // Cleanup old messages periodically
    cleanupOldMessages()

    console.log(`[v0] Broadcast from ${clientId}:`, message.type, `(buffer size: ${broadcastBuffer.length})`)

    return NextResponse.json({ success: true, id: messageId, timestamp: Date.now() })
  } catch (error) {
    console.error("[v0] Broadcast error:", error)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}

// GET endpoint for polling (fast polling for all clients)
export async function GET(request: Request) {
  const url = new URL(request.url)
  const since = parseInt(url.searchParams.get("since") || "0", 10)
  const clientId = url.searchParams.get("clientId") || ""

  cleanupOldMessages()

  // Filter messages - send to clients that aren't the source
  const messages = broadcastBuffer
    .filter((b) => b.timestamp > since)
    .filter((b) => {
      // Don't send messages back to their source
      const isNestHub = clientId.includes("nest")
      const isDesktop = !isNestHub
      const sourceIsNestHub = b.clientSource.includes("nest")
      const sourceIsDesktop = !sourceIsNestHub
      
      return (isNestHub && sourceIsDesktop) || (isDesktop && sourceIsNestHub)
    })
    .map((b) => b.message)

  return NextResponse.json({
    messages,
    timestamp: Date.now(),
    bufferSize: broadcastBuffer.length,
  })
}
