"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { Radio, Users, Volume2, Layers, Play, Pause, Camera, Mic, Youtube, Wifi, WifiOff } from "lucide-react"
import { obsWebSocket, type OBSScene } from "@/lib/obs-websocket"

// Button configuration type
interface QuickButton {
  id: string
  title: string
  icon: React.ReactNode
  color: string
  actionType: "obs-scene" | "sound" | "mute" | "custom"
  actionPayload?: string
}

// Default buttons - will be updated when OBS connects
const defaultButtons: QuickButton[] = [
  { id: "scene1", title: "Scene 1", icon: <Layers className="h-6 w-6" />, color: "oklch(0.65 0.3 300)", actionType: "obs-scene", actionPayload: "Scene 1" },
  { id: "scene2", title: "Scene 2", icon: <Layers className="h-6 w-6" />, color: "oklch(0.65 0.3 300)", actionType: "obs-scene", actionPayload: "Scene 2" },
  { id: "brb", title: "BRB", icon: <Pause className="h-6 w-6" />, color: "oklch(0.7 0.25 330)", actionType: "obs-scene", actionPayload: "BRB" },
  { id: "start", title: "Start", icon: <Play className="h-6 w-6" />, color: "oklch(0.75 0.2 140)", actionType: "obs-scene", actionPayload: "Starting Soon" },
  { id: "cam1", title: "Cam 1", icon: <Camera className="h-6 w-6" />, color: "oklch(0.8 0.2 195)", actionType: "obs-scene", actionPayload: "Camera 1" },
  { id: "cam2", title: "Cam 2", icon: <Camera className="h-6 w-6" />, color: "oklch(0.8 0.2 195)", actionType: "obs-scene", actionPayload: "Camera 2" },
  { id: "mute", title: "Mute", icon: <Mic className="h-6 w-6" />, color: "oklch(0.65 0.2 25)", actionType: "mute" },
  { id: "sfx", title: "Airhorn", icon: <Volume2 className="h-6 w-6" />, color: "oklch(0.75 0.2 60)", actionType: "sound", actionPayload: "/sounds/airhorn.mp3" },
]

// Chat message type
interface ChatMessage {
  id: string
  username: string
  message: string
  isCyan?: boolean
  isPink?: boolean
}

export default function NestHubPage() {
  const [buttons, setButtons] = useState<QuickButton[]>(defaultButtons)
  const [pressedButton, setPressedButton] = useState<string | null>(null)
  const [viewers, setViewers] = useState(0)
  const [isLive, setIsLive] = useState(false)
  const [obsConnected, setObsConnected] = useState(false)
  const [currentScene, setCurrentScene] = useState<string>("")
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [youtubeVideoId, setYoutubeVideoId] = useState<string>("")
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState<string>("")
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastPollTime = useRef<number>(0)

  // Update time on client side only to avoid hydration mismatch
  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString())
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Connect to OBS on mount
  useEffect(() => {
    const connectToOBS = async () => {
      try {
        // Try to connect with default settings
        await obsWebSocket.connect("ws://localhost:4455")
      } catch (error) {
        console.log("[NestHub] OBS not available, running in standalone mode")
      }
    }

    // Listen for OBS connection changes
    const unsubscribe = obsWebSocket.onConnectionChange((connected) => {
      setObsConnected(connected)
      
      if (connected) {
        // Fetch current scene
        obsWebSocket.getSceneList().then((data) => {
          setCurrentScene(data.currentProgramSceneName)
          
          // Update buttons with actual scene names
          const sceneButtons = data.scenes.slice(0, 4).map((scene, index) => ({
            id: `scene-${index}`,
            title: scene.sceneName.substring(0, 10),
            icon: <Layers className="h-6 w-6" />,
            color: "oklch(0.65 0.3 300)",
            actionType: "obs-scene" as const,
            actionPayload: scene.sceneName,
          }))
          
          setButtons(prev => [
            ...sceneButtons,
            ...prev.slice(4),
          ])
        })

        // Subscribe to scene changes
        obsWebSocket.on("CurrentProgramSceneChanged", (data) => {
          setCurrentScene(data.sceneName)
        })
      }
    })

    connectToOBS()

    return () => {
      unsubscribe()
    }
  }, [])

  // Poll for sync messages from desktop - 500ms for responsive Nest Hub
  useEffect(() => {
    const clientId = `nesthub-${Math.random().toString(36).substring(7)}`
    
    const pollMessages = async () => {
      try {
        const response = await fetch(`/api/sync/broadcast?since=${lastPollTime.current}&clientId=${clientId}`)
        const data = await response.json()
        lastPollTime.current = data.timestamp

        for (const message of data.messages) {
          if (message.source !== "nest-hub") {
            if (message.type === "state_sync") {
              if (message.data.viewers !== undefined) setViewers(message.data.viewers)
              if (message.data.isLive !== undefined) setIsLive(message.data.isLive)
              if (message.data.youtubeVideoId) setYoutubeVideoId(message.data.youtubeVideoId)
            }
            if (message.type === "chat_messages") {
              setChatMessages(message.data.messages || [])
            }
          }
        }
      } catch (error) {
        // Silently fail - desktop might not be sending
      }
    }

    pollIntervalRef.current = setInterval(pollMessages, 500)
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    }
  }, [])

  // Send command to OBS overlay
  const sendOverlayCommand = useCallback(async (type: string, payload?: Record<string, unknown>) => {
    try {
      await fetch("/api/overlay/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, payload }),
      })
    } catch (error) {
      console.error("[NestHub] Failed to send overlay command:", error)
    }
  }, [])

  // Handle button press
  const handleButtonPress = useCallback(async (button: QuickButton) => {
    setPressedButton(button.id)

    // Visual feedback
    setTimeout(() => setPressedButton(null), 200)

    // Execute action
    switch (button.actionType) {
      case "obs-scene":
        if (button.actionPayload) {
          // Send scene change to overlay
          sendOverlayCommand("scene-change", { scene: button.actionPayload })
          
          if (obsConnected) {
            try {
              await obsWebSocket.setCurrentProgramScene(button.actionPayload)
              setCurrentScene(button.actionPayload)
            } catch (error) {
              console.error("[NestHub] Failed to switch scene:", error)
            }
          }
        }
        // Send to desktop via API
        await fetch("/api/sync/broadcast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: "nest-hub",
            message: { type: "scene_change", data: { sceneName: button.actionPayload }, source: "nest-hub" },
          }),
        }).catch(() => {})
        break

      case "sound":
        if (button.actionPayload) {
          try {
            const audio = new Audio(button.actionPayload)
            audio.play()
            // Also play on overlay
            sendOverlayCommand("sound", { soundUrl: button.actionPayload })
          } catch (error) {
            console.error("[NestHub] Failed to play sound:", error)
          }
        }
        break

      case "mute":
        setIsMuted(!isMuted)
        // Show mute indicator on overlay
        sendOverlayCommand("notification", {
          title: isMuted ? "Mic Unmuted" : "Mic Muted",
          message: "",
          duration: 2000,
          style: "cyber",
          position: "bottom-right"
        })
        
        if (obsConnected) {
          try {
            await obsWebSocket.toggleInputMute("Mic/Aux")
          } catch (error) {
            console.error("[NestHub] Failed to toggle mute:", error)
          }
        }
        await fetch("/api/sync/broadcast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: "nest-hub",
            message: { type: "button_press", data: { buttonId: button.id, action: "mute" }, source: "nest-hub" },
          }),
        }).catch(() => {})
        break
    }

    // Send button press to desktop
    await fetch("/api/sync/broadcast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: "nest-hub",
        message: { type: "button_press", data: { buttonId: button.id }, source: "nest-hub" },
      }),
    }).catch(() => {})
  }, [obsConnected, isMuted, sendOverlayCommand])

  const embedUrl = youtubeVideoId
    ? `https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&mute=1&controls=0&modestbranding=1`
    : null

  return (
    <div
      className="w-[1024px] h-[600px] bg-background overflow-hidden flex flex-col select-none"
      style={{ maxWidth: "100vw", maxHeight: "100vh", touchAction: "manipulation" }}
    >
      {/* Header Bar */}
      <header className="flex items-center justify-between px-4 py-2 bg-card/50 border-b border-border/50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-neon-purple text-glow-purple uppercase tracking-wider">
            StreamDeck
          </h1>
          {isLive && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-destructive/90">
              <Radio className="h-3 w-3 text-destructive-foreground animate-pulse" />
              <span className="text-xs font-bold text-destructive-foreground uppercase">Live</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          {/* OBS Status */}
          <div className="flex items-center gap-1.5 text-xs">
            {obsConnected ? (
              <Wifi className="h-3.5 w-3.5 text-accent" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-muted-foreground" />
            )}
            <span className={obsConnected ? "text-accent" : "text-muted-foreground"}>
              OBS
            </span>
          </div>
          {/* Current Scene */}
          {currentScene && (
            <div className="px-2 py-0.5 rounded bg-accent/20 text-accent text-xs font-medium">
              {currentScene}
            </div>
          )}
          {/* Viewers */}
          <div className="flex items-center gap-2 text-accent">
            <Users className="h-4 w-4" />
            <span className="text-sm font-mono font-bold">{viewers.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex gap-3 p-3 min-h-0">
        {/* Video Preview & Chat */}
        <div className="flex-1 flex flex-col gap-3 min-w-0">
          {/* Video Preview */}
          <div className="relative flex-1 rounded-xl overflow-hidden bg-dark-base border border-border border-glow min-h-0">
            {embedUrl ? (
              <iframe
                src={embedUrl}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Stream Preview"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-muted/20">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <div className="w-16 h-16 rounded-full bg-muted/30 flex items-center justify-center border border-border">
                    <Youtube className="h-8 w-8 text-destructive" />
                  </div>
                  <p className="text-sm">Stream Preview</p>
                  <p className="text-xs text-muted-foreground/70">Connect from desktop</p>
                </div>
              </div>
            )}
            {/* Scanlines */}
            <div className="absolute inset-0 scanlines pointer-events-none" />
          </div>

          {/* Chat */}
          <div className="h-[120px] rounded-xl bg-card/50 border border-border/50 overflow-hidden flex flex-col flex-shrink-0">
            <div className="px-3 py-1.5 border-b border-border/50 bg-muted/30 flex items-center gap-2">
              <Youtube className="h-3 w-3 text-destructive" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Live Chat
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {chatMessages.length > 0 ? (
                chatMessages.slice(-10).map((msg) => (
                  <div key={msg.id} className="text-xs leading-relaxed">
                    <span
                      className={cn(
                        "font-semibold mr-1",
                        msg.isPink && "text-neon-pink",
                        msg.isCyan && "text-neon-cyan",
                        !msg.isPink && !msg.isCyan && "text-accent"
                      )}
                    >
                      {msg.username}:
                    </span>
                    <span className="text-foreground/90">{msg.message}</span>
                  </div>
                ))
              ) : (
                <p className="text-[10px] text-muted-foreground text-center py-4">
                  Chat synced from desktop
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Action Buttons - 2x4 Grid */}
        <div className="w-[240px] flex flex-col gap-2 flex-shrink-0">
          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
            Quick Actions
          </span>
          <div className="grid grid-cols-2 gap-2 flex-1">
            {buttons.map((button) => (
              <button
                key={button.id}
                onClick={() => handleButtonPress(button)}
                onTouchStart={(e) => {
                  e.preventDefault()
                  handleButtonPress(button)
                }}
                onMouseDown={(e) => {
                  if (e.button === 0) {
                    e.preventDefault()
                    handleButtonPress(button)
                  }
                }}
                style={{ "--btn-glow": button.color } as React.CSSProperties}
                className={cn(
                  "rounded-xl border-2 transition-all duration-100",
                  "flex flex-col items-center justify-center gap-1.5 p-3",
                  "bg-card/80 backdrop-blur-sm",
                  "border-[var(--btn-glow)]",
                  "shadow-[0_0_12px_var(--btn-glow,oklch(0.65_0.3_300/0.4))]",
                  "active:scale-90 active:brightness-150",
                  "hover:shadow-[0_0_25px_var(--btn-glow,oklch(0.65_0.3_300/0.6))]",
                  "touch-manipulation",
                  pressedButton === button.id && "scale-90 brightness-150 shadow-[0_0_35px_var(--btn-glow)]",
                  button.actionType === "mute" && isMuted && "bg-destructive/30 border-destructive",
                  currentScene === button.actionPayload && button.actionType === "obs-scene" && "ring-2 ring-accent ring-offset-2 ring-offset-background"
                )}
              >
                <div style={{ color: button.color }}>{button.icon}</div>
                <span className="text-[11px] font-medium text-foreground/90 truncate w-full text-center">
                  {button.title}
                </span>
                {button.actionType === "mute" && isMuted && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="px-4 py-1.5 border-t border-border/30 bg-card/30 flex items-center justify-between flex-shrink-0">
        <span className="text-[10px] text-muted-foreground">
          Touch-optimized for Nest Hub
        </span>
        <span className="text-[10px] text-muted-foreground">
          {currentTime}
        </span>
      </footer>
    </div>
  )
}
