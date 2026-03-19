import { NextRequest, NextResponse } from "next/server"

// In-memory command queue (in production, use Redis or Upstash)
interface QueuedCommand {
  id: string
  command: {
    type: string
    payload?: Record<string, unknown>
  }
  timestamp: number
  processed?: boolean
}

// Global command queue
declare global {
  // eslint-disable-next-line no-var
  var overlayCommandQueue: QueuedCommand[]
  // eslint-disable-next-line no-var
  var lastCleanupTime: number
}

if (!global.overlayCommandQueue) {
  global.overlayCommandQueue = []
  global.lastCleanupTime = Date.now()
}

// Cleanup old commands (older than 60 seconds) - less frequently
function cleanupOldCommands() {
  const now = Date.now()
  // Only cleanup every 10 seconds
  if (now - global.lastCleanupTime < 10000) return
  
  global.lastCleanupTime = now
  const cutoff = now - 60000
  const initialLength = global.overlayCommandQueue.length
  global.overlayCommandQueue = global.overlayCommandQueue.filter(cmd => cmd.timestamp > cutoff)
  
  if (initialLength !== global.overlayCommandQueue.length) {
    console.log(`[v0] Cleaned up ${initialLength - global.overlayCommandQueue.length} old commands`)
  }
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
      // lastId not found, start from last 10 commands to avoid missing updates
      commands = global.overlayCommandQueue.slice(-10)
    }
  } else {
    // No lastId (first poll), return nothing to avoid replay
    commands = []
  }
  
  if (commands.length > 0) {
    console.log(`[v0] POLL: Returning ${commands.length} commands. Total queue: ${global.overlayCommandQueue.length}`)
    commands.forEach(cmd => console.log(`[v0] POLL CMD: ${cmd.command.type}`))
  }
  
  return NextResponse.json({ 
    commands,
    count: commands.length,
    queueSize: global.overlayCommandQueue.length
  })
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
