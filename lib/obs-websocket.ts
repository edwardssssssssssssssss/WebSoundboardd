// OBS WebSocket Service
// Compatible with OBS WebSocket 5.x protocol

export interface OBSScene {
  sceneName: string
  sceneIndex: number
}

export interface OBSInput {
  inputName: string
  inputKind: string
  inputUuid: string
}

export interface OBSStreamStatus {
  outputActive: boolean
  outputBytes: number
  outputDuration: number
  outputCongestion: number
  outputSkippedFrames: number
  outputTotalFrames: number
}

export interface OBSStats {
  cpuUsage: number
  memoryUsage: number
  availableDiskSpace: number
  activeFps: number
  averageFrameRenderTime: number
  renderSkippedFrames: number
  renderTotalFrames: number
}

type OBSEventCallback = (data: any) => void

class OBSWebSocketService {
  private ws: WebSocket | null = null
  private connected = false
  private messageId = 0
  private pendingRequests: Map<string, { resolve: (data: any) => void; reject: (error: Error) => void }> = new Map()
  private eventListeners: Map<string, OBSEventCallback[]> = new Map()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectTimeout: NodeJS.Timeout | null = null

  // Connection status listeners
  private connectionListeners: ((connected: boolean) => void)[] = []

  onConnectionChange(callback: (connected: boolean) => void): () => void {
    this.connectionListeners.push(callback)
    // Return unsubscribe function
    return () => {
      this.connectionListeners = this.connectionListeners.filter((cb) => cb !== callback)
    }
  }

  private notifyConnectionChange(connected: boolean): void {
    this.connected = connected
    this.connectionListeners.forEach((cb) => cb(connected))
  }

  async connect(url: string, password?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Close existing connection if any
        this.disconnect()

        this.ws = new WebSocket(url)

        this.ws.onopen = () => {
          console.log("[OBS] WebSocket connected, awaiting identification")
        }

        this.ws.onmessage = async (event) => {
          try {
            const message = JSON.parse(event.data)
            await this.handleMessage(message, password, resolve, reject)
          } catch (error) {
            console.error("[OBS] Error parsing message:", error)
          }
        }

        this.ws.onerror = () => {
          // Silent error - connection failed, will retry
          reject(new Error("WebSocket connection failed"))
        }

        this.ws.onclose = () => {
          console.log("[OBS] WebSocket closed")
          this.notifyConnectionChange(false)
          this.attemptReconnect(url, password)
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  private async handleMessage(
    message: any,
    password: string | undefined,
    resolveConnect?: (value: void) => void,
    rejectConnect?: (error: Error) => void
  ): Promise<void> {
    const { op, d } = message

    switch (op) {
      case 0: // Hello
        // Respond with Identify
        const identifyPayload: any = {
          rpcVersion: 1,
        }

        if (password && d.authentication) {
          // Generate authentication string
          const { challenge, salt } = d.authentication
          const authResponse = await this.generateAuthString(password, salt, challenge)
          identifyPayload.authentication = authResponse
        }

        this.send(1, identifyPayload) // Identify
        break

      case 2: // Identified
        console.log("[OBS] Successfully identified")
        this.notifyConnectionChange(true)
        this.reconnectAttempts = 0
        resolveConnect?.()
        break

      case 5: // Event
        this.handleEvent(d.eventType, d.eventData)
        break

      case 7: // RequestResponse
        const requestId = d.requestId
        const pending = this.pendingRequests.get(requestId)
        if (pending) {
          if (d.requestStatus.result) {
            pending.resolve(d.responseData)
          } else {
            pending.reject(new Error(d.requestStatus.comment || "Request failed"))
          }
          this.pendingRequests.delete(requestId)
        }
        break
    }
  }

  private async generateAuthString(password: string, salt: string, challenge: string): Promise<string> {
    const encoder = new TextEncoder()
    
    // Create SHA-256 hash of password + salt
    const secret = await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(password + salt)
    )
    const secretBase64 = btoa(String.fromCharCode(...new Uint8Array(secret)))
    
    // Create SHA-256 hash of secret + challenge
    const auth = await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(secretBase64 + challenge)
    )
    
    return btoa(String.fromCharCode(...new Uint8Array(auth)))
  }

  private send(op: number, d: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ op, d }))
    }
  }

  private request(requestType: string, requestData?: any): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.connected || this.ws?.readyState !== WebSocket.OPEN) {
        reject(new Error("Not connected to OBS"))
        return
      }

      const requestId = `req-${++this.messageId}`
      this.pendingRequests.set(requestId, { resolve, reject })

      this.send(6, {
        requestType,
        requestId,
        requestData,
      })

      // Timeout after 10 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId)
          reject(new Error("Request timeout"))
        }
      }, 10000)
    })
  }

  private handleEvent(eventType: string, eventData: any): void {
    const listeners = this.eventListeners.get(eventType) || []
    listeners.forEach((callback) => callback(eventData))

    // Also notify "all" listeners
    const allListeners = this.eventListeners.get("*") || []
    allListeners.forEach((callback) => callback({ eventType, eventData }))
  }

  private attemptReconnect(url: string, password?: string): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("[OBS] Max reconnection attempts reached")
      return
    }

    this.reconnectAttempts++
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000)

    this.reconnectTimeout = setTimeout(() => {
      this.connect(url, password).catch(() => {
        // Silent reconnection failure
      })
    }, delay)
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout)
      this.reconnectTimeout = null
    }
    
    this.reconnectAttempts = this.maxReconnectAttempts // Prevent auto-reconnect
    
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    
    this.notifyConnectionChange(false)
    this.pendingRequests.clear()
  }

  isConnected(): boolean {
    return this.connected
  }

  // Event subscription
  on(eventType: string, callback: OBSEventCallback): () => void {
    if (!this.eventListeners.has(eventType)) {
      this.eventListeners.set(eventType, [])
    }
    this.eventListeners.get(eventType)!.push(callback)

    return () => {
      const listeners = this.eventListeners.get(eventType) || []
      this.eventListeners.set(
        eventType,
        listeners.filter((cb) => cb !== callback)
      )
    }
  }

  // Scene methods
  async getSceneList(): Promise<{ currentProgramSceneName: string; scenes: OBSScene[] }> {
    return this.request("GetSceneList")
  }

  async setCurrentProgramScene(sceneName: string): Promise<void> {
    await this.request("SetCurrentProgramScene", { sceneName })
  }

  async setCurrentPreviewScene(sceneName: string): Promise<void> {
    await this.request("SetCurrentPreviewScene", { sceneName })
  }

  // Streaming methods
  async getStreamStatus(): Promise<OBSStreamStatus> {
    return this.request("GetStreamStatus")
  }

  async startStream(): Promise<void> {
    await this.request("StartStream")
  }

  async stopStream(): Promise<void> {
    await this.request("StopStream")
  }

  async toggleStream(): Promise<boolean> {
    const result = await this.request("ToggleStream")
    return result.outputActive
  }

  // Recording methods
  async startRecord(): Promise<void> {
    await this.request("StartRecord")
  }

  async stopRecord(): Promise<string> {
    const result = await this.request("StopRecord")
    return result.outputPath
  }

  async toggleRecord(): Promise<boolean> {
    const result = await this.request("ToggleRecord")
    return result.outputActive
  }

  // Input/Source methods
  async getInputList(): Promise<OBSInput[]> {
    const result = await this.request("GetInputList")
    return result.inputs
  }

  async setInputMute(inputName: string, inputMuted: boolean): Promise<void> {
    await this.request("SetInputMute", { inputName, inputMuted })
  }

  async toggleInputMute(inputName: string): Promise<boolean> {
    const result = await this.request("ToggleInputMute", { inputName })
    return result.inputMuted
  }

  async setInputVolume(inputName: string, inputVolumeDb: number): Promise<void> {
    await this.request("SetInputVolume", { inputName, inputVolumeDb })
  }

  // Stats
  async getStats(): Promise<OBSStats> {
    return this.request("GetStats")
  }

  // Source visibility
  async setSceneItemEnabled(
    sceneName: string,
    sceneItemId: number,
    enabled: boolean
  ): Promise<void> {
    await this.request("SetSceneItemEnabled", {
      sceneName,
      sceneItemId,
      sceneItemEnabled: enabled,
    })
  }

  async getSceneItemId(sceneName: string, sourceName: string): Promise<number> {
    const result = await this.request("GetSceneItemId", { sceneName, sourceName })
    return result.sceneItemId
  }
}

export const obsWebSocket = new OBSWebSocketService()
