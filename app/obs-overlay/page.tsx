"use client"

import { useEffect, useState, useCallback, useRef } from "react"

interface OverlayCommand {
  type: "alert" | "notification" | "text" | "image" | "sound" | "scene-change" | "clear"
  payload?: {
    title?: string
    message?: string
    imageUrl?: string
    soundUrl?: string
    duration?: number
    scene?: string
    position?: "top-left" | "top-center" | "top-right" | "center" | "bottom-left" | "bottom-center" | "bottom-right"
    style?: "default" | "cyber" | "minimal" | "dramatic"
  }
}

interface AlertDisplay {
  id: string
  command: OverlayCommand
  visible: boolean
}

export default function OBSOverlayPage() {
  const [connected, setConnected] = useState(false)
  const [alerts, setAlerts] = useState<AlertDisplay[]>([])
  const [currentScene, setCurrentScene] = useState<string>("")
  const [showSceneIndicator, setShowSceneIndicator] = useState(false)
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastCommandIdRef = useRef<string>("")

  // Poll for commands instead of SSE (more reliable in OBS browser source)
  const pollCommands = useCallback(async () => {
    try {
      const response = await fetch("/api/overlay/poll?lastId=" + lastCommandIdRef.current)
      if (response.ok) {
        const data = await response.json()
        if (!connected) setConnected(true)
        
        if (data.commands && data.commands.length > 0) {
          console.log("[v0] OBS: Received", data.commands.length, "commands. Queue size:", data.queueSize)
          data.commands.forEach((cmd: { id: string; command: OverlayCommand }) => {
            console.log("[v0] OBS: Processing command:", cmd.command.type)
            lastCommandIdRef.current = cmd.id
            handleCommand(cmd.command)
          })
        }
      } else {
        console.log("[v0] OBS: Poll response not ok:", response.status)
      }
    } catch (error) {
      console.log("[v0] OBS: Poll error:", error instanceof Error ? error.message : String(error))
    }
  }, [connected])

  const handleCommand = useCallback((command: OverlayCommand) => {
    const id = Math.random().toString(36).substring(7)

    switch (command.type) {
      case "alert":
      case "notification":
      case "text":
      case "image":
        setAlerts(prev => [...prev, { id, command, visible: true }])
        
        const duration = command.payload?.duration || 5000
        setTimeout(() => {
          setAlerts(prev => prev.map(a => 
            a.id === id ? { ...a, visible: false } : a
          ))
          setTimeout(() => {
            setAlerts(prev => prev.filter(a => a.id !== id))
          }, 500)
        }, duration)
        break

      case "scene-change":
        if (command.payload?.scene) {
          setCurrentScene(command.payload.scene)
          setShowSceneIndicator(true)
          setTimeout(() => setShowSceneIndicator(false), 2000)
        }
        break

      case "sound":
        if (command.payload?.soundUrl) {
          const audio = new Audio(command.payload.soundUrl)
          audio.crossOrigin = "anonymous"
          audio.volume = 1.0
          audio.play().catch(() => {})
        }
        break

      case "clear":
        setAlerts([])
        break
    }
  }, [])

  useEffect(() => {
    // Start polling - 250ms for instant feedback in OBS
    pollCommands()
    pollIntervalRef.current = setInterval(pollCommands, 250)

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
      }
    }
  }, [pollCommands])

  const getPositionClasses = (position?: string) => {
    const base = "absolute"
    switch (position) {
      case "top-left": return `${base} top-8 left-8`
      case "top-center": return `${base} top-8 left-1/2 -translate-x-1/2`
      case "top-right": return `${base} top-8 right-8`
      case "center": return `${base} top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`
      case "bottom-left": return `${base} bottom-8 left-8`
      case "bottom-center": return `${base} bottom-8 left-1/2 -translate-x-1/2`
      case "bottom-right": return `${base} bottom-8 right-8`
      default: return `${base} top-8 left-1/2 -translate-x-1/2`
    }
  }

  return (
    <div style={{ 
      position: "fixed",
      top: 0,
      left: 0,
      width: "100vw", 
      height: "100vh", 
      overflow: "hidden",
      background: "transparent",
      margin: 0,
      padding: 0
    }}>
      {/* Scene change indicator */}
      {showSceneIndicator && (
        <div 
          style={{
            position: "absolute",
            top: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            animation: "fadeIn 0.3s ease-out"
          }}
        >
          <div style={{
            background: "rgba(0, 0, 0, 0.9)",
            border: "1px solid rgba(168, 85, 247, 0.5)",
            padding: "12px 24px",
            borderRadius: "8px",
            boxShadow: "0 4px 20px rgba(168, 85, 247, 0.2)"
          }}>
            <p style={{
              color: "#a855f7",
              fontSize: "14px",
              fontWeight: 500,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              margin: 0,
              textShadow: "0 0 10px #a855f7"
            }}>
              Scene: {currentScene}
            </p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className={getPositionClasses(alert.command.payload?.position)}
          style={{
            transition: "all 0.5s ease",
            opacity: alert.visible ? 1 : 0,
            transform: alert.visible ? "scale(1)" : "scale(0.95)"
          }}
        >
          <AlertContent command={alert.command} />
        </div>
      ))}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(-50%) translateY(-10px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </div>
  )
}

function AlertContent({ command }: { command: OverlayCommand }) {
  const style = command.payload?.style || "cyber"

  if (command.type === "image" && command.payload?.imageUrl) {
    return (
      <div style={{ animation: "fadeIn 0.3s ease-out" }}>
        <img 
          src={command.payload.imageUrl} 
          alt="" 
          style={{
            maxWidth: "400px",
            maxHeight: "400px",
            borderRadius: "8px",
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)"
          }}
        />
      </div>
    )
  }

  const styles: Record<string, React.CSSProperties> = {
    default: {
      background: "rgba(0,0,0,0.9)",
      border: "1px solid rgba(255,255,255,0.2)",
      color: "white"
    },
    cyber: {
      background: "rgba(0,0,0,0.95)",
      border: "1px solid rgba(168, 85, 247, 0.6)",
      color: "white",
      boxShadow: "0 4px 20px rgba(168, 85, 247, 0.3)"
    },
    minimal: {
      background: "rgba(255,255,255,0.1)",
      backdropFilter: "blur(10px)",
      border: "1px solid rgba(255,255,255,0.1)",
      color: "white"
    },
    dramatic: {
      background: "linear-gradient(135deg, rgba(168,85,247,0.9), rgba(34,211,238,0.9))",
      border: "1px solid rgba(255,255,255,0.3)",
      color: "white",
      boxShadow: "0 8px 32px rgba(0,0,0,0.3)"
    }
  }

  return (
    <div style={{
      ...styles[style],
      padding: "16px 24px",
      borderRadius: "12px",
      minWidth: "300px",
      maxWidth: "500px",
      animation: "fadeIn 0.3s ease-out"
    }}>
      {command.payload?.title && (
        <h3 style={{
          fontSize: "18px",
          fontWeight: "bold",
          marginBottom: command.payload.message ? "4px" : 0,
          color: style === "cyber" ? "#22d3ee" : "inherit",
          textTransform: style === "cyber" ? "uppercase" : "none",
          letterSpacing: style === "cyber" ? "0.1em" : "normal",
          textShadow: style === "cyber" ? "0 0 10px #22d3ee" : "none"
        }}>
          {command.payload.title}
        </h3>
      )}
      {command.payload?.message && (
        <p style={{
          fontSize: "14px",
          opacity: 0.9,
          margin: 0,
          color: style === "cyber" ? "#d1d5db" : "inherit"
        }}>
          {command.payload.message}
        </p>
      )}
    </div>
  )
}
