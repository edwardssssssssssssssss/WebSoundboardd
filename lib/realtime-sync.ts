// Real-time sync service for cross-device communication
// Uses Server-Sent Events (SSE) for real-time updates

export interface SyncState {
  buttons: ButtonAction[]
  activeScene: string
  isLive: boolean
  viewers: number
  timestamp: number
}

export interface ButtonAction {
  buttonId: string
  pressed: boolean
  timestamp: number
}

export interface SyncMessage {
  type: "button_press" | "scene_change" | "state_sync" | "heartbeat"
  data: any
  timestamp: number
  source: "desktop" | "nest-hub"
}

type SyncEventCallback = (message: SyncMessage) => void

class RealtimeSyncService {
  private eventSource: EventSource | null = null
  private listeners: Map<string, SyncEventCallback[]> = new Map()
  private clientId: string
  private isDesktop: boolean
  private baseUrl: string
  private reconnectAttempts = 0
  private maxReconnectAttempts = 10
  private reconnectTimeout: NodeJS.Timeout | null = null

  constructor() {
    this.clientId = this.generateClientId()
    this.isDesktop = typeof window !== "undefined" && window.innerWidth > 1024
    this.baseUrl = typeof window !== "undefined" ? window.location.origin : ""
  }

  private generateClientId(): string {
    return `client-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
  }

  // Connect to SSE endpoint
  connect(): void {
    if (typeof window === "undefined") return
    
    if (this.eventSource) {
      this.eventSource.close()
    }

    const url = `${this.baseUrl}/api/sync/events?clientId=${this.clientId}&type=${this.isDesktop ? "desktop" : "nesthub"}`
    
    this.eventSource = new EventSource(url)

    this.eventSource.onopen = () => {
      console.log("[Sync] Connected to sync server")
      this.reconnectAttempts = 0
    }

    this.eventSource.onmessage = (event) => {
      try {
        const message: SyncMessage = JSON.parse(event.data)
        this.handleMessage(message)
      } catch (error) {
        console.error("[Sync] Error parsing message:", error)
      }
    }

    this.eventSource.onerror = () => {
      console.error("[Sync] Connection error")
      this.eventSource?.close()
      this.attemptReconnect()
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("[Sync] Max reconnection attempts reached")
      return
    }

    this.reconnectAttempts++
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000)

    console.log(`[Sync] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`)

    this.reconnectTimeout = setTimeout(() => {
      this.connect()
    }, delay)
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout)
      this.reconnectTimeout = null
    }
    
    this.reconnectAttempts = this.maxReconnectAttempts
    
    if (this.eventSource) {
      this.eventSource.close()
      this.eventSource = null
    }
  }

  private handleMessage(message: SyncMessage): void {
    // Don't process messages from same source
    const mySource = this.isDesktop ? "desktop" : "nest-hub"
    if (message.source === mySource) return

    const listeners = this.listeners.get(message.type) || []
    listeners.forEach((callback) => callback(message))

    // Also notify "all" listeners
    const allListeners = this.listeners.get("*") || []
    allListeners.forEach((callback) => callback(message))
  }

  // Subscribe to events
  on(eventType: string, callback: SyncEventCallback): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, [])
    }
    this.listeners.get(eventType)!.push(callback)

    return () => {
      const listeners = this.listeners.get(eventType) || []
      this.listeners.set(
        eventType,
        listeners.filter((cb) => cb !== callback)
      )
    }
  }

  // Send message to other clients
  async send(message: Omit<SyncMessage, "timestamp" | "source">): Promise<void> {
    const fullMessage: SyncMessage = {
      ...message,
      timestamp: Date.now(),
      source: this.isDesktop ? "desktop" : "nest-hub",
    }

    try {
      await fetch(`${this.baseUrl}/api/sync/broadcast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clientId: this.clientId,
          message: fullMessage,
        }),
      })
    } catch (error) {
      console.error("[Sync] Error sending message:", error)
    }
  }

  // Convenience methods
  sendButtonPress(buttonId: string): void {
    this.send({
      type: "button_press",
      data: { buttonId, pressed: true },
    })
  }

  sendSceneChange(sceneName: string): void {
    this.send({
      type: "scene_change",
      data: { sceneName },
    })
  }

  sendStateSync(state: Partial<SyncState>): void {
    this.send({
      type: "state_sync",
      data: state,
    })
  }
}

export const realtimeSync = new RealtimeSyncService()
