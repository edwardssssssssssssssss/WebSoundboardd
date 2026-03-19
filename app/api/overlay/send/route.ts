import { NextRequest, NextResponse } from "next/server"

// Use the same global queue as poll endpoint
declare global {
  // eslint-disable-next-line no-var
  var overlayCommandQueue: Array<{
    id: string
    command: { type: string; payload?: Record<string, unknown> }
    timestamp: number
  }>
}

if (!global.overlayCommandQueue) {
  global.overlayCommandQueue = []
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, payload } = body

    if (!type) {
      return NextResponse.json({ error: "Missing type" }, { status: 400 })
    }

    const command = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      command: { type, payload },
      timestamp: Date.now()
    }

    global.overlayCommandQueue.push(command)
    
    // Keep only last 200 commands for better retention
    if (global.overlayCommandQueue.length > 200) {
      global.overlayCommandQueue = global.overlayCommandQueue.slice(-100)
    }

    console.log(`[v0] Overlay command queued: ${type} (queue size: ${global.overlayCommandQueue.length})`)

    return NextResponse.json({ 
      success: true, 
      message: "Command queued for OBS",
      id: command.id,
      queueSize: global.overlayCommandQueue.length
    })
  } catch (error) {
    console.error("[v0] Overlay send error:", error)
    return NextResponse.json({ error: "Failed to send command" }, { status: 500 })
  }
}
