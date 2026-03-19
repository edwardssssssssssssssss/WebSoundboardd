// Broadcast endpoint for sending messages to all connected clients
import { NextResponse } from "next/server"

// Shared message queue (in production use Redis)
const messageQueue: Array<{ clientId: string; message: any; timestamp: number }> = []

// Track broadcast messages for polling
const broadcastBuffer: Array<{ message: any; timestamp: number }> = []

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

    // Add to broadcast buffer
    broadcastBuffer.push({
      message: {
        ...message,
        timestamp: Date.now(),
      },
      timestamp: Date.now(),
    })

    // Keep only last 100 messages
    while (broadcastBuffer.length > 100) {
      broadcastBuffer.shift()
    }

    // Clean old messages (older than 30 seconds)
    const now = Date.now()
    while (broadcastBuffer.length > 0 && now - broadcastBuffer[0].timestamp > 30000) {
      broadcastBuffer.shift()
    }

    console.log(`[Broadcast] Message from ${clientId}:`, message.type)

    return NextResponse.json({ success: true, timestamp: Date.now() })
  } catch (error) {
    console.error("[Broadcast] Error:", error)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}

// GET endpoint for polling (fallback if SSE doesn't work)
export async function GET(request: Request) {
  const url = new URL(request.url)
  const since = parseInt(url.searchParams.get("since") || "0", 10)
  const clientId = url.searchParams.get("clientId")

  const messages = broadcastBuffer
    .filter((b) => b.timestamp > since)
    .map((b) => b.message)
    .filter((m) => m.source !== (clientId?.includes("nest") ? "nest-hub" : "desktop"))

  return NextResponse.json({
    messages,
    timestamp: Date.now(),
  })
}
