"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { StreamDeckGrid, ButtonConfigPanel, type StreamDeckButtonConfig } from "@/components/stream-deck"
import { LiveVideoPreview, StreamMetrics, LiveChat, GlobalSettings } from "@/components/dashboard"
import { obsWebSocket } from "@/lib/obs-websocket"

// Default button configurations
const defaultButtons: StreamDeckButtonConfig[] = [
  { id: "button-0", title: "Scene 1", iconUrl: "monitor", glowColor: "oklch(0.65 0.3 300)", actionType: "obs-scene", actionPayload: "Scene 1" },
  { id: "button-1", title: "Scene 2", iconUrl: "monitor", glowColor: "oklch(0.65 0.3 300)", actionType: "obs-scene", actionPayload: "Scene 2" },
  { id: "button-2", title: "BRB", iconUrl: "pause", glowColor: "oklch(0.7 0.25 330)", actionType: "obs-scene", actionPayload: "BRB" },
  { id: "button-3", title: "Starting", iconUrl: "play", glowColor: "oklch(0.75 0.2 140)", actionType: "obs-scene", actionPayload: "Starting Soon" },
  { id: "button-4", title: "Ending", iconUrl: "layers", glowColor: "oklch(0.65 0.2 25)", actionType: "obs-scene", actionPayload: "Ending" },
  { id: "button-5", title: "Airhorn", iconUrl: "volume", glowColor: "oklch(0.8 0.2 195)", actionType: "soundboard-url", actionPayload: "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" },
  { id: "button-6", title: "Applause", iconUrl: "music", glowColor: "oklch(0.8 0.2 195)", actionType: "soundboard-url", actionPayload: "https://assets.mixkit.co/active_storage/sfx/573/573-preview.mp3" },
  { id: "button-7", title: "Sad Trombone", iconUrl: "music", glowColor: "oklch(0.8 0.2 195)", actionType: "soundboard-url", actionPayload: "https://assets.mixkit.co/active_storage/sfx/1798/1798-preview.mp3" },
  { id: "button-8", title: "Camera 1", iconUrl: "camera", glowColor: "oklch(0.65 0.3 300)", actionType: "obs-scene", actionPayload: "Camera 1" },
  { id: "button-9", title: "Camera 2", iconUrl: "camera", glowColor: "oklch(0.65 0.3 300)", actionType: "obs-scene", actionPayload: "Camera 2" },
  { id: "button-10", title: "Full Screen", iconUrl: "monitor", glowColor: "oklch(0.7 0.25 330)", actionType: "obs-scene", actionPayload: "Full Screen" },
  { id: "button-11", title: "Mute Mic", iconUrl: "mic", glowColor: "oklch(0.65 0.2 25)", actionType: "soundboard-local", actionPayload: "" },
  { id: "button-12", title: "Overlay 1", iconUrl: "image", glowColor: "oklch(0.75 0.2 60)", actionType: "overlay-image", actionPayload: "" },
  { id: "button-13", title: "Overlay 2", iconUrl: "image", glowColor: "oklch(0.75 0.2 60)", actionType: "overlay-image", actionPayload: "" },
  { id: "button-14", title: "Video", iconUrl: "video", glowColor: "oklch(0.7 0.25 330)", actionType: "overlay-video", actionPayload: "" },
  { id: "button-15", title: "Alert", iconUrl: "zap", glowColor: "oklch(0.65 0.2 25)", actionType: "soundboard-url", actionPayload: "https://assets.mixkit.co/active_storage/sfx/2799/2799-preview.mp3" },
]

export default function DashboardPage() {
  const [buttons, setButtons] = useState<StreamDeckButtonConfig[]>(defaultButtons)
  const [selectedButtonId, setSelectedButtonId] = useState<string | null>(null)
  const [obsConnected, setObsConnected] = useState(false)
  const [currentScene, setCurrentScene] = useState<string>("")
  const [youtubeVideoId, setYoutubeVideoId] = useState<string>("")
  const [isLive, setIsLive] = useState(false)
  const [viewers, setViewers] = useState(0)
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastPollTime = useRef<number>(0)

  const selectedButton = buttons.find((b) => b.id === selectedButtonId) || null

  // Listen for OBS connection and subscribe to events
  useEffect(() => {
    const unsubscribe = obsWebSocket.onConnectionChange((connected) => {
      setObsConnected(connected)

      if (connected) {
        // Fetch current scene
        obsWebSocket.getSceneList().then((data) => {
          setCurrentScene(data.currentProgramSceneName)
        }).catch(console.error)

        // Get stream status
        obsWebSocket.getStreamStatus().then((status) => {
          setIsLive(status.outputActive)
        }).catch(console.error)
      }
    })

    // Subscribe to OBS events
    const unsubSceneChange = obsWebSocket.on("CurrentProgramSceneChanged", (data) => {
      setCurrentScene(data.sceneName)
    })

    const unsubStreamState = obsWebSocket.on("StreamStateChanged", (data) => {
      setIsLive(data.outputActive)
    })

    return () => {
      unsubscribe()
      unsubSceneChange()
      unsubStreamState()
    }
  }, [])

  // Poll for messages from Nest Hub
  useEffect(() => {
    const pollMessages = async () => {
      try {
        const response = await fetch(`/api/sync/broadcast?since=${lastPollTime.current}&clientId=desktop`)
        const data = await response.json()
        lastPollTime.current = data.timestamp

        for (const message of data.messages) {
          if (message.source === "nest-hub") {
            if (message.type === "button_press") {
              // Flash the corresponding button
              const buttonId = message.data.buttonId
              // Handle scene change from Nest Hub
              if (message.data.action === "mute") {
                // Could handle mute state here
              }
            }
            if (message.type === "scene_change") {
              setCurrentScene(message.data.sceneName)
            }
          }
        }
      } catch {
        // Silently fail
      }
    }

    pollIntervalRef.current = setInterval(pollMessages, 1000)
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    }
  }, [])

  // Sync state and chat messages to Nest Hub
  useEffect(() => {
    const syncState = async () => {
      try {
        // Sync main state
        await fetch("/api/sync/broadcast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: "desktop",
            message: {
              type: "state_sync",
              data: { viewers, isLive, youtubeVideoId },
              source: "desktop",
            },
          }),
        })

        // Try to sync chat messages (will be empty on initial load)
        const iframeWindow = document.querySelector('iframe[src*="youtube.com/live_chat"]')?.contentWindow
        if (iframeWindow) {
          try {
            // Poll chat messages from YouTube iframe
            const chatMessages: Array<{ id: string; username: string; message: string; isCyan?: boolean; isPink?: boolean }> = []
            const chatItems = iframeWindow.document?.querySelectorAll?.('yt-live-chat-text-message-renderer')
            if (chatItems && chatItems.length > 0) {
              Array.from(chatItems).slice(-5).forEach((item: any, idx: number) => {
                const author = item.querySelector('#author-name')?.textContent || 'Anonymous'
                const msg = item.querySelector('#message')?.textContent || ''
                if (msg) {
                  chatMessages.push({
                    id: `msg-${idx}`,
                    username: author,
                    message: msg,
                    isCyan: idx % 2 === 0,
                    isPink: idx % 2 === 1
                  })
                }
              })
            }
            
            if (chatMessages.length > 0) {
              await fetch("/api/sync/broadcast", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  clientId: "desktop",
                  message: {
                    type: "chat_messages",
                    data: { messages: chatMessages },
                    source: "desktop",
                  },
                }),
              }).catch(() => {})
            }
          } catch {
            // iFrame access denied, silently skip
          }
        }
      } catch {
        // Silently fail
      }
    }

    const interval = setInterval(syncState, 1000)
    return () => clearInterval(interval)
  }, [viewers, isLive, youtubeVideoId])

  // Send command to OBS overlay
  const sendOverlayCommand = useCallback(async (type: string, payload?: Record<string, unknown>) => {
    try {
      console.log("[v0] Sending overlay command to OBS:", type, payload)
      const response = await fetch("/api/overlay/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, payload }),
      })
      const data = await response.json()
      console.log("[v0] OBS command response:", data)
    } catch (error) {
      console.error("[v0] OBS command failed:", error)
    }
  }, [])

  const handleButtonPress = useCallback(async (id: string) => {
    const button = buttons.find((b) => b.id === id)
    if (!button || button.isEmpty) return

    console.log("[v0] Button action:", button.title, "Type:", button.actionType)

    // Handle the button action
    switch (button.actionType) {
      case "soundboard-local":
      case "soundboard-url":
        if (button.actionPayload) {
          try {
            const audio = new Audio(button.actionPayload)
            audio.crossOrigin = "anonymous"
            audio.volume = 1.0
            const playPromise = audio.play()
            if (playPromise !== undefined) {
              playPromise.catch(() => {})
            }
            // Also play on overlay
            sendOverlayCommand("sound", { soundUrl: button.actionPayload })
          } catch (error) {
            console.error("Audio error:", error)
          }
        }
        break
      case "obs-scene":
        if (button.actionPayload) {
          // Send scene change to overlay
          sendOverlayCommand("scene-change", { scene: button.actionPayload })
          
          if (obsConnected) {
            try {
              await obsWebSocket.setCurrentProgramScene(button.actionPayload)
              setCurrentScene(button.actionPayload)
              // Sync to Nest Hub
              await fetch("/api/sync/broadcast", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  clientId: "desktop",
                  message: { type: "scene_change", data: { sceneName: button.actionPayload }, source: "desktop" },
                }),
              })
            } catch (error) {
              console.error("[Dashboard] Failed to switch scene:", error)
            }
          }
        }
        break
      case "overlay-image":
        if (button.actionPayload) {
          sendOverlayCommand("image", { 
            imageUrl: button.actionPayload,
            duration: 5000,
            position: "center"
          })
        }
        break
      case "overlay-video":
        if (button.actionPayload) {
          sendOverlayCommand("notification", { 
            title: "Video Playing",
            message: button.title,
            duration: 3000,
            style: "cyber"
          })
        }
        break
    }
  }, [buttons, obsConnected, sendOverlayCommand])

  const handleButtonSelect = useCallback((id: string) => {
    setSelectedButtonId((prev) => (prev === id ? null : id))
  }, [])

  const handleButtonSave = useCallback((config: StreamDeckButtonConfig) => {
    setButtons((prev) =>
      prev.map((b) => (b.id === config.id ? config : b))
    )
    setSelectedButtonId(null)
  }, [])

  const handleConfigClose = useCallback(() => {
    setSelectedButtonId(null)
  }, [])

  const handleVideoIdChange = useCallback((videoId: string) => {
    setYoutubeVideoId(videoId)
  }, [])

  const handleOBSConnectionChange = useCallback((connected: boolean) => {
    setObsConnected(connected)
  }, [])

  return (
    <div className="min-h-screen bg-background p-4 lg:p-6">
      {/* Header */}
      <header className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neon-purple text-glow-purple uppercase tracking-widest">
              StreamDeck Pro
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Live Production Control Dashboard
              {currentScene && (
                <span className="ml-2 px-2 py-0.5 rounded bg-accent/20 text-accent text-xs font-medium">
                  {currentScene}
                </span>
              )}
            </p>
          </div>
          <GlobalSettings
            obsConnected={obsConnected}
            onOBSConnectionChange={handleOBSConnectionChange}
          />
        </div>
      </header>

      {/* Main Content - Two Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Column 1: Live Performance Monitor */}
        <div className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-neon-purple text-glow-purple uppercase tracking-wider">
            Live Performance Monitor
          </h2>

          <LiveVideoPreview
            youtubeVideoId={youtubeVideoId}
            isLive={isLive}
            onVideoIdChange={handleVideoIdChange}
          />

          <StreamMetrics
            viewers={viewers}
            bitrate="6000 kbps"
            droppedFrames={0}
            fps={60}
          />

          <LiveChat />
        </div>

        {/* Column 2: Custom Control Panel */}
        <div className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-neon-purple text-glow-purple uppercase tracking-wider">
            Custom Controls
          </h2>

          {/* Stream Deck Grid */}
          <StreamDeckGrid
            buttons={buttons}
            columns={8}
            rows={4}
            onButtonPress={handleButtonPress}
            onButtonSelect={handleButtonSelect}
            selectedButtonId={selectedButtonId}
            buttonSize="md"
            currentScene={currentScene}
          />

          {/* Button Configuration Panel */}
          {selectedButton && (
            <ButtonConfigPanel
              button={selectedButton}
              onSave={handleButtonSave}
              onClose={handleConfigClose}
            />
          )}

          {/* Test Controls */}
          <div className="p-4 rounded-xl bg-card/50 border border-border/30 space-y-3">
            <h3 className="text-sm font-semibold">Debug Controls</h3>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => {
                  console.log("[v0] TEST: Manual OBS command")
                  sendOverlayCommand("test", { message: "Manual test command" })
                }}
                className="px-3 py-2 bg-red-500/20 border border-red-500/50 rounded text-xs hover:bg-red-500/30"
              >
                Send Test Command
              </button>
              <button
                onClick={() => {
                  console.log("[v0] TEST: Playing test audio")
                  const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3")
                  audio.crossOrigin = "anonymous"
                  audio.play().catch(e => console.error("[v0] Audio error:", e))
                }}
                className="px-3 py-2 bg-blue-500/20 border border-blue-500/50 rounded text-xs hover:bg-blue-500/30"
              >
                Test Audio
              </button>
              <button
                onClick={() => {
                  console.log("[v0] Queue size:", (global as any).overlayCommandQueue?.length || "Unknown")
                  alert("Check console for queue size")
                }}
                className="px-3 py-2 bg-purple-500/20 border border-purple-500/50 rounded text-xs hover:bg-purple-500/30"
              >
                Check Queue
              </button>
            </div>
          </div>

          {/* Instructions when no button selected */}
          {!selectedButton && (
            <div className="p-4 rounded-xl bg-card/30 border border-border/30 text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                Click any button to configure its action
              </p>
              {!obsConnected && (
                <p className="text-xs text-accent">
                  Connect to OBS for scene switching functionality
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
