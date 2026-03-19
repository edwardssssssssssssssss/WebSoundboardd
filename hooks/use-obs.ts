"use client"

import { useState, useEffect, useCallback } from "react"
import { obsWebSocket, type OBSScene, type OBSStreamStatus, type OBSStats } from "@/lib/obs-websocket"

interface OBSState {
  isConnected: boolean
  isConnecting: boolean
  error: string | null
  scenes: OBSScene[]
  currentScene: string
  streamStatus: OBSStreamStatus | null
  stats: OBSStats | null
}

export function useOBS() {
  const [state, setState] = useState<OBSState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    scenes: [],
    currentScene: "",
    streamStatus: null,
    stats: null,
  })

  // Load saved connection settings
  const savedUrl = typeof window !== "undefined" 
    ? localStorage.getItem("obs_websocket_url") || "ws://localhost:4455" 
    : "ws://localhost:4455"
  const savedPassword = typeof window !== "undefined" 
    ? localStorage.getItem("obs_websocket_password") || "" 
    : ""

  // Listen for connection changes
  useEffect(() => {
    const unsubscribe = obsWebSocket.onConnectionChange((connected) => {
      setState((prev) => ({
        ...prev,
        isConnected: connected,
        isConnecting: false,
        error: connected ? null : prev.error,
      }))

      if (connected) {
        // Fetch initial data
        fetchScenes()
        fetchStreamStatus()
        fetchStats()
      }
    })

    // Subscribe to events
    const unsubSceneChange = obsWebSocket.on("CurrentProgramSceneChanged", (data) => {
      setState((prev) => ({ ...prev, currentScene: data.sceneName }))
    })

    const unsubStreamState = obsWebSocket.on("StreamStateChanged", () => {
      fetchStreamStatus()
    })

    // Check if already connected
    if (obsWebSocket.isConnected()) {
      setState((prev) => ({ ...prev, isConnected: true }))
      fetchScenes()
      fetchStreamStatus()
    }

    return () => {
      unsubscribe()
      unsubSceneChange()
      unsubStreamState()
    }
  }, [])

  // Periodic stats update
  useEffect(() => {
    if (!state.isConnected) return

    const interval = setInterval(() => {
      fetchStats()
      fetchStreamStatus()
    }, 5000)

    return () => clearInterval(interval)
  }, [state.isConnected])

  const fetchScenes = async () => {
    try {
      const data = await obsWebSocket.getSceneList()
      setState((prev) => ({
        ...prev,
        scenes: data.scenes,
        currentScene: data.currentProgramSceneName,
      }))
    } catch (error) {
      console.error("[useOBS] Failed to fetch scenes:", error)
    }
  }

  const fetchStreamStatus = async () => {
    try {
      const status = await obsWebSocket.getStreamStatus()
      setState((prev) => ({ ...prev, streamStatus: status }))
    } catch (error) {
      console.error("[useOBS] Failed to fetch stream status:", error)
    }
  }

  const fetchStats = async () => {
    try {
      const stats = await obsWebSocket.getStats()
      setState((prev) => ({ ...prev, stats }))
    } catch (error) {
      console.error("[useOBS] Failed to fetch stats:", error)
    }
  }

  const connect = useCallback(async (url?: string, password?: string) => {
    setState((prev) => ({ ...prev, isConnecting: true, error: null }))

    const connectUrl = url || savedUrl
    const connectPassword = password || savedPassword

    try {
      await obsWebSocket.connect(connectUrl, connectPassword)
      
      // Save settings on successful connection
      if (typeof window !== "undefined") {
        localStorage.setItem("obs_websocket_url", connectUrl)
        if (connectPassword) {
          localStorage.setItem("obs_websocket_password", connectPassword)
        }
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isConnecting: false,
        error: (error as Error).message,
      }))
    }
  }, [savedUrl, savedPassword])

  const disconnect = useCallback(() => {
    obsWebSocket.disconnect()
  }, [])

  const setScene = useCallback(async (sceneName: string) => {
    try {
      await obsWebSocket.setCurrentProgramScene(sceneName)
    } catch (error) {
      setState((prev) => ({ ...prev, error: (error as Error).message }))
    }
  }, [])

  const toggleStream = useCallback(async () => {
    try {
      await obsWebSocket.toggleStream()
    } catch (error) {
      setState((prev) => ({ ...prev, error: (error as Error).message }))
    }
  }, [])

  const toggleRecord = useCallback(async () => {
    try {
      await obsWebSocket.toggleRecord()
    } catch (error) {
      setState((prev) => ({ ...prev, error: (error as Error).message }))
    }
  }, [])

  const toggleMute = useCallback(async (inputName: string) => {
    try {
      await obsWebSocket.toggleInputMute(inputName)
    } catch (error) {
      setState((prev) => ({ ...prev, error: (error as Error).message }))
    }
  }, [])

  return {
    ...state,
    connect,
    disconnect,
    setScene,
    toggleStream,
    toggleRecord,
    toggleMute,
    refreshScenes: fetchScenes,
    refreshStats: fetchStats,
  }
}
