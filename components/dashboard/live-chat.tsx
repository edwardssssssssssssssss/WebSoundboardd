"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Trash2, Youtube, RefreshCw, CheckCircle2, ExternalLink, Link2 } from "lucide-react"

interface ChatMessage {
  id: string
  username: string
  message: string
  timestamp: Date
  avatarUrl?: string
  isModerator?: boolean
  isSubscriber?: boolean
  isChatOwner?: boolean
}

interface LiveChatProps {
  className?: string
}

// Extract video ID from various YouTube URL formats
function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/ // Just the ID
  ]
  
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

export function LiveChat({ className }: LiveChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [youtubeUrl, setYoutubeUrl] = useState("")
  const [videoId, setVideoId] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight
    }
  }, [messages])

  // Load saved URL from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("youtube-live-url")
    if (saved) {
      setYoutubeUrl(saved)
      const id = extractVideoId(saved)
      if (id) {
        setVideoId(id)
        setIsConnected(true)
      }
    }
  }, [])

  // Connect to YouTube Live Chat
  const handleConnect = useCallback(() => {
    setIsLoading(true)
    setError(null)

    const id = extractVideoId(youtubeUrl)
    
    if (!id) {
      setError("URL YouTube tidak valid. Masukkan URL video/live stream.")
      setIsLoading(false)
      return
    }

    // Save to localStorage
    localStorage.setItem("youtube-live-url", youtubeUrl)
    setVideoId(id)
    setIsConnected(true)
    setIsLoading(false)
  }, [youtubeUrl])

  // Disconnect
  const handleDisconnect = useCallback(() => {
    setIsConnected(false)
    setVideoId(null)
    setMessages([])
    localStorage.removeItem("youtube-live-url")
  }, [])

  const handleClearChat = useCallback(() => {
    setMessages([])
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleConnect()
    }
  }

  // Get embed URL for YouTube Live Chat
  const getChatEmbedUrl = () => {
    if (!videoId) return ""
    return `https://www.youtube.com/live_chat?v=${videoId}&embed_domain=${typeof window !== "undefined" ? window.location.hostname : "localhost"}`
  }

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl bg-card/50 border border-border/50 overflow-hidden",
        className
      )}
    >
      {/* Chat Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 bg-muted/30">
        <div className="flex items-center gap-2">
          <Youtube className="h-4 w-4 text-destructive" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            YouTube Live Chat
          </span>
          {isConnected && (
            <span className="flex items-center gap-1 text-[10px] text-accent">
              <CheckCircle2 className="h-3 w-3" />
              Connected
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {isConnected && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleDisconnect}
                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                title="Disconnect"
              >
                <Link2 className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClearChat}
                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                title="Clear chat"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="px-3 py-2 bg-destructive/20 border-b border-destructive/30 text-destructive text-xs">
          {error}
        </div>
      )}

      {/* Not Connected State */}
      {!isConnected && (
        <div className="flex-1 flex flex-col p-4 min-h-[200px]">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center">
              <Youtube className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">Connect YouTube Live Chat</h3>
              <p className="text-[10px] text-muted-foreground">Paste link video/live stream</p>
            </div>
          </div>
          
          <div className="space-y-2">
            <Input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="https://youtube.com/watch?v=... atau https://youtube.com/live/..."
              className="text-xs bg-muted/50 border-border"
            />
            <Button
              onClick={handleConnect}
              disabled={isLoading || !youtubeUrl.trim()}
              className="w-full bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs"
              size="sm"
            >
              {isLoading ? (
                <RefreshCw className="h-3 w-3 mr-2 animate-spin" />
              ) : (
                <Youtube className="h-3 w-3 mr-2" />
              )}
              Connect Live Chat
            </Button>
          </div>

          <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-border/30">
            <p className="text-[10px] text-muted-foreground mb-2 font-medium">Cara mendapatkan URL:</p>
            <ol className="text-[10px] text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Buka YouTube Studio dan mulai live stream</li>
              <li>Copy URL dari browser (contoh: youtube.com/watch?v=xxxxx)</li>
              <li>Paste URL di atas dan klik Connect</li>
            </ol>
          </div>

          <a
            href="https://studio.youtube.com/channel/UC/livestreaming"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1 mt-3 text-[10px] text-muted-foreground hover:text-accent"
          >
            Open YouTube Studio
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      )}

      {/* Connected - Show YouTube Chat Iframe */}
      {isConnected && videoId && (
        <div className="flex-1 min-h-[250px] relative">
          <iframe
            ref={iframeRef}
            src={getChatEmbedUrl()}
            className="w-full h-full min-h-[250px] border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ 
              colorScheme: "dark",
              background: "transparent"
            }}
          />
          
          {/* Overlay info */}
          <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-gradient-to-t from-background/90 to-transparent">
            <p className="text-[9px] text-muted-foreground truncate">
              Video ID: {videoId}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
