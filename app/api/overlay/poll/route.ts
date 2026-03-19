import { NextRequest, NextResponse } from "next/server"

// In-memory command queue (in production, use Redis or similar)
interface QueuedCommand {
  id: string
  command: {
    type: string
    payload?: Record<string, unknown>
  }
  timestamp: number
}

// Global command queue
declare global {
  // eslint-disable-next-line no-var
  var overlayCommandQueue: QueuedCommand[]
}

if (!global.overlayCommandQueue) {
  global.overlayCommandQueue = []
}

// Cleanup old commands (older than 30 seconds)
function cleanupOldCommands() {
  const cutoff = Date.now() - 30000
  global.overlayCommandQueue = global.overlayCommandQueue.filter(cmd => cmd.timestamp > cutoff)
}

export async function GET(request: NextRequest) {
  cleanupOldCommands()
  
  const lastId = request.nextUrl.searchParams.get("lastId") || ""
  
  // Find commands after lastId
  let commands: QueuedCommand[] = []
  
  if (lastId) {
    const lastIndex = global.overlayCommandQueue.findIndex(cmd => cmd.id === lastId)
    if (lastIndex >= 0) {
      commands = global.overlayCommandQueue.slice(lastIndex + 1)
    } else {
      // lastId not found, return all recent commands
      commands = global.overlayCommandQueue
    }
  } else {
    // No lastId, return nothing (first poll)
    commands = []
  }
  
  return NextResponse.json({ commands })
}

// POST to add command to queue (called by send endpoint)
export async function POST(request: NextRequest) {
  try {
    const { type, payload } = await request.json()
    
    const command: QueuedCommand = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      command: { type, payload },
      timestamp: Date.now()
    }
    
    global.overlayCommandQueue.push(command)
    
    // Keep queue size reasonable
    if (global.overlayCommandQueue.length > 100) {
      global.overlayCommandQueue = global.overlayCommandQueue.slice(-50)
    }
    
    return NextResponse.json({ success: true, id: command.id })
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
}
