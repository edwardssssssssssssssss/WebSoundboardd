"use client"

import { useState, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Radio, Youtube, ExternalLink, RefreshCw, Link2, Check, Settings } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

interface LiveVideoPreviewProps {
  youtubeVideoId?: string
  isLive?: boolean
  onVideoIdChange?: (videoId: string) => void
  className?: string
}

export function LiveVideoPreview({
  youtubeVideoId,
  isLive = false,
  onVideoIdChange,
  className,
}: LiveVideoPreviewProps) {
  const [videoId, setVideoId] = useState(youtubeVideoId || "")
  const [inputValue, setInputValue] = useState("")
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isCopied, setIsCopied] = useState(false)

  // Parse YouTube URL or video ID
  const parseYouTubeInput = (input: string): string | null => {
    const trimmed = input.trim()
    
    // Direct video ID (11 characters)
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return trimmed
    }

    // YouTube URL patterns
    const patterns = [
      /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    ]

    for (const pattern of patterns) {
      const match = trimmed.match(pattern)
      if (match) return match[1]
    }

    return null
  }

  const handleSetVideoId = useCallback(() => {
    const parsed = parseYouTubeInput(inputValue)
    if (parsed) {
      setVideoId(parsed)
      onVideoIdChange?.(parsed)
      setIsSettingsOpen(false)
      setInputValue("")
    }
  }, [inputValue, onVideoIdChange])

  const handleCopyEmbedUrl = useCallback(() => {
    if (videoId) {
      const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1`
      navigator.clipboard.writeText(embedUrl)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    }
  }, [videoId])

  const embedUrl = videoId
    ? `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0&modestbranding=1&rel=0&enablejsapi=1`
    : null

  return (
    <div
      className={cn(
        "relative rounded-xl overflow-hidden bg-dark-base border border-border border-glow",
        className
      )}
    >
      {/* Live Indicator */}
      {isLive && (
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/90 backdrop-blur-sm">
          <Radio className="h-3 w-3 text-destructive-foreground animate-pulse" />
          <span className="text-xs font-bold text-destructive-foreground uppercase tracking-wider">
            Live
          </span>
        </div>
      )}

      {/* Settings Button */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-3 right-3 z-10 h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="bg-card border-border border-glow">
          <DialogHeader>
            <DialogTitle className="text-neon-purple text-glow-purple uppercase tracking-wider flex items-center gap-2">
              <Youtube className="h-5 w-5 text-destructive" />
              YouTube Stream Settings
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">
              Connect your YouTube live stream to preview it in the dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                YouTube Live URL or Video ID
              </Label>
              <div className="flex gap-2">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or video ID"
                  className="flex-1 bg-muted/50 border-border focus:border-primary"
                />
                <Button
                  onClick={handleSetVideoId}
                  disabled={!parseYouTubeInput(inputValue)}
                  className="bg-primary text-primary-foreground"
                >
                  Set
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Paste your YouTube live stream URL or video ID
              </p>
            </div>

            {videoId && (
              <div className="space-y-2 pt-2 border-t border-border/50">
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                  Current Video ID
                </Label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 rounded bg-muted/50 text-sm font-mono">
                    {videoId}
                  </code>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyEmbedUrl}
                    className="border-border"
                  >
                    {isCopied ? <Check className="h-4 w-4 text-accent" /> : <Link2 className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    asChild
                    className="border-border"
                  >
                    <a
                      href={`https://youtube.com/watch?v=${videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-border/50">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                How to get your stream URL:
              </h4>
              <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal list-inside">
                <li>Go to YouTube Studio</li>
                <li>Click "Go Live" or open your scheduled stream</li>
                <li>Copy the "Share" URL or video ID from the stream page</li>
                <li>Paste it above to preview your stream</li>
              </ol>
              <a
                href="https://studio.youtube.com/channel/UC/livestreaming"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-3 text-xs text-accent hover:underline"
              >
                Open YouTube Studio
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Video Container */}
      <div className="aspect-video w-full bg-muted/20 flex items-center justify-center">
        {embedUrl ? (
          <iframe
            src={embedUrl}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="YouTube Live Stream Preview"
          />
        ) : (
          <div className="flex flex-col items-center gap-4 text-muted-foreground p-6 text-center">
            <div className="w-20 h-20 rounded-full bg-muted/30 flex items-center justify-center border border-border">
              <Youtube className="h-10 w-10 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-1">No Stream Connected</p>
              <p className="text-xs text-muted-foreground/70 mb-4 max-w-[250px]">
                Click the settings button to add your YouTube stream URL
              </p>
            </div>
            <Button
              onClick={() => setIsSettingsOpen(true)}
              variant="outline"
              className="border-destructive text-destructive hover:bg-destructive/10"
            >
              <Youtube className="h-4 w-4 mr-2" />
              Connect YouTube Stream
            </Button>
          </div>
        )}
      </div>

      {/* Scanlines Overlay */}
      <div className="absolute inset-0 scanlines pointer-events-none" />
    </div>
  )
}
