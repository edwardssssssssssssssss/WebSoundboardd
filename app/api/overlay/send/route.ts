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
    
    // Keep only last 100 commands
    if (global.overlayCommandQueue.length > 100) {
      global.overlayCommandQueue = global.overlayCommandQueue.slice(-50)
    }

    return NextResponse.json({ 
      success: true, 
      message: "Command sent",
      id: command.id
    })
  } catch {
    return NextResponse.json({ error: "Failed to send command" }, { status: 500 })
  }
}
