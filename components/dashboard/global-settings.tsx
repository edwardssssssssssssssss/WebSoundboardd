"use client"

import { useState, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Cast,
  Settings,
  Wifi,
  WifiOff,
  Monitor,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Youtube,
  HelpCircle,
} from "lucide-react"
import { obsWebSocket, type OBSScene } from "@/lib/obs-websocket"

interface GlobalSettingsProps {
  obsConnected?: boolean
  onOBSConnectionChange?: (connected: boolean) => void
  onCastToNestHub?: () => void
  className?: string
}

export function GlobalSettings({
  obsConnected: propObsConnected,
  onOBSConnectionChange,
  onCastToNestHub,
  className,
}: GlobalSettingsProps) {
  const [obsUrl, setObsUrl] = useState("ws://localhost:4455")
  const [obsPassword, setObsPassword] = useState("")
  const [isConnecting, setIsConnecting] = useState(false)
  const [obsConnected, setObsConnected] = useState(propObsConnected || false)
  const [obsScenes, setObsScenes] = useState<OBSScene[]>([])
  const [currentScene, setCurrentScene] = useState<string>("")
  const [obsError, setObsError] = useState<string | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  const [nestHubUrl, setNestHubUrl] = useState("")
  const [overlayUrl, setOverlayUrl] = useState("")
  const [isOverlayCopied, setIsOverlayCopied] = useState(false)

  // Get URLs
  useEffect(() => {
    if (typeof window !== "undefined") {
      setNestHubUrl(`${window.location.origin}/nest-hub`)
      setOverlayUrl(`${window.location.origin}/obs-overlay`)
    }
  }, [])

  // Listen for OBS connection changes
  useEffect(() => {
    const unsubscribe = obsWebSocket.onConnectionChange((connected) => {
      setObsConnected(connected)
      onOBSConnectionChange?.(connected)
    })
    return () => unsubscribe()
  }, [onOBSConnectionChange])

  // Fetch scenes when connected
  useEffect(() => {
    if (obsConnected) {
      obsWebSocket.getSceneList().then((data) => {
        setObsScenes(data.scenes)
        setCurrentScene(data.currentProgramSceneName)
      }).catch(console.error)
    }
  }, [obsConnected])

  // Connect to OBS
  const handleOBSConnect = useCallback(async () => {
    setIsConnecting(true)
    setObsError(null)

    try {
      await obsWebSocket.connect(obsUrl, obsPassword || undefined)
      setObsConnected(true)
    } catch (error) {
      setObsError((error as Error).message)
      setObsConnected(false)
    } finally {
      setIsConnecting(false)
    }
  }, [obsUrl, obsPassword])

  // Disconnect from OBS
  const handleOBSDisconnect = useCallback(() => {
    obsWebSocket.disconnect()
    setObsConnected(false)
    setObsScenes([])
    setCurrentScene("")
  }, [])

  // Copy Nest Hub URL
  const handleCopyNestHubUrl = useCallback(() => {
    navigator.clipboard.writeText(nestHubUrl)
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }, [nestHubUrl])

  // Copy Overlay URL
  const handleCopyOverlayUrl = useCallback(() => {
    navigator.clipboard.writeText(overlayUrl)
    setIsOverlayCopied(true)
    setTimeout(() => setIsOverlayCopied(false), 2000)
  }, [overlayUrl])

  // Open Nest Hub in new window
  const handleOpenNestHub = useCallback(() => {
    window.open("/nest-hub", "nest-hub-window", "width=1024,height=600,menubar=no,toolbar=no,location=no,status=no")
    onCastToNestHub?.()
  }, [onCastToNestHub])

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-3 rounded-xl bg-card/50 border border-border/50",
        className
      )}
    >
      {/* OBS Status */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30">
        {obsConnected ? (
          <Wifi className="h-4 w-4 text-accent" />
        ) : (
          <WifiOff className="h-4 w-4 text-destructive" />
        )}
        <span className="text-xs font-medium">
          OBS: {obsConnected ? "Connected" : "Disconnected"}
        </span>
        {!obsConnected && !isConnecting && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleOBSConnect}
            className="h-5 w-5 text-muted-foreground hover:text-accent"
            title="Connect to OBS"
          >
            <RefreshCw className="h-3 w-3" />
          </Button>
        )}
        {isConnecting && (
          <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Current Scene (if connected) */}
      {obsConnected && currentScene && (
        <div className="px-2 py-1 rounded-md bg-accent/20 text-accent text-xs font-medium">
          {currentScene}
        </div>
      )}

      {/* Cast Button */}
      <Button
        onClick={handleOpenNestHub}
        className="bg-primary text-primary-foreground hover:glow-purple"
      >
        <Cast className="h-4 w-4 mr-2" />
        Open Nest Hub
      </Button>

      {/* Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="border-border hover:border-primary hover:bg-primary/10"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="bg-card border-border border-glow max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-neon-purple text-glow-purple uppercase tracking-wider">
              Settings & Setup Guide
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">
              Configure OBS WebSocket, YouTube integration, and Nest Hub settings.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="overlay" className="mt-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overlay">OBS Overlay</TabsTrigger>
              <TabsTrigger value="obs">OBS Connect</TabsTrigger>
              <TabsTrigger value="youtube">YouTube</TabsTrigger>
              <TabsTrigger value="nesthub">Nest Hub</TabsTrigger>
            </TabsList>

            {/* OBS Overlay Tab - Like Saweria */}
            <TabsContent value="overlay" className="space-y-4 mt-4">
              <div className="p-4 rounded-lg bg-accent/10 border border-accent/30">
                <div className="flex items-start gap-3">
                  <ExternalLink className="h-6 w-6 text-accent flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-foreground mb-1">OBS Browser Source Overlay</h4>
                    <p className="text-xs text-muted-foreground">
                      Add this URL as a Browser Source in OBS to display alerts, notifications, and scene indicators.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                  Overlay URL (Copy this to OBS)
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={overlayUrl}
                    readOnly
                    className="flex-1 bg-muted/50 border-border font-mono text-xs"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyOverlayUrl}
                    className="border-border"
                  >
                    {isOverlayCopied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-3 text-xs text-muted-foreground">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <HelpCircle className="h-4 w-4" />
                  Cara Setup di OBS (Seperti Saweria)
                </h4>

                <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                  <p className="font-medium text-foreground">Step 1: Tambahkan Browser Source</p>
                  <ol className="list-decimal list-inside space-y-1.5 ml-2">
                    <li>Buka OBS Studio</li>
                    <li>Di panel <code className="px-1 py-0.5 rounded bg-muted">Sources</code>, klik <code className="px-1 py-0.5 rounded bg-muted">+</code></li>
                    <li>Pilih <code className="px-1 py-0.5 rounded bg-muted">Browser</code></li>
                    <li>Beri nama (contoh: &quot;StreamDeck Overlay&quot;)</li>
                    <li>Klik <code className="px-1 py-0.5 rounded bg-muted">OK</code></li>
                  </ol>
                </div>

                <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                  <p className="font-medium text-foreground">Step 2: Konfigurasi Browser Source</p>
                  <ol className="list-decimal list-inside space-y-1.5 ml-2">
                    <li>Paste URL di atas ke field <code className="px-1 py-0.5 rounded bg-muted">URL</code></li>
                    <li>Set <code className="px-1 py-0.5 rounded bg-muted">Width: 1920</code> dan <code className="px-1 py-0.5 rounded bg-muted">Height: 1080</code></li>
                    <li>Centang <code className="px-1 py-0.5 rounded bg-muted">Shutdown source when not visible</code></li>
                    <li>Centang <code className="px-1 py-0.5 rounded bg-muted">Refresh browser when scene becomes active</code></li>
                    <li>Klik <code className="px-1 py-0.5 rounded bg-muted">OK</code></li>
                  </ol>
                </div>

                <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                  <p className="font-medium text-foreground">Step 3: Posisikan Overlay</p>
                  <ol className="list-decimal list-inside space-y-1.5 ml-2">
                    <li>Drag Browser Source ke posisi yang diinginkan</li>
                    <li>Resize agar memenuhi canvas (biasanya 1920x1080)</li>
                    <li>Pastikan overlay ada di layer paling atas</li>
                  </ol>
                </div>

                <div className="p-3 rounded-lg bg-primary/10 border border-primary/30">
                  <p className="font-medium text-primary mb-1">Cara Kerja</p>
                  <p>Ketika kamu menekan tombol di Dashboard atau Nest Hub, overlay akan menampilkan alert, notifikasi, atau indikator scene change secara real-time. Background overlay transparan sehingga tidak menutupi konten stream.</p>
                </div>

                <Button
                  variant="outline"
                  onClick={() => window.open("/obs-overlay", "_blank")}
                  className="w-full border-border"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Test Overlay di Browser
                </Button>
              </div>
            </TabsContent>

            {/* OBS Tab */}
            <TabsContent value="obs" className="space-y-4 mt-4">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/30">
                {obsConnected ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-accent" />
                    <span className="text-sm font-medium text-accent">Connected to OBS</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleOBSDisconnect}
                      className="ml-auto text-xs"
                    >
                      Disconnect
                    </Button>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Not connected</span>
                  </>
                )}
              </div>

              {obsError && (
                <div className="p-3 rounded-lg bg-destructive/20 text-destructive text-sm">
                  {obsError}
                </div>
              )}

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                    OBS WebSocket URL
                  </Label>
                  <Input
                    value={obsUrl}
                    onChange={(e) => setObsUrl(e.target.value)}
                    placeholder="ws://localhost:4455"
                    className="bg-muted/50 border-border focus:border-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                    Password (if set)
                  </Label>
                  <Input
                    type="password"
                    value={obsPassword}
                    onChange={(e) => setObsPassword(e.target.value)}
                    placeholder="Enter OBS WebSocket password"
                    className="bg-muted/50 border-border focus:border-primary"
                  />
                </div>

                <Button
                  onClick={handleOBSConnect}
                  disabled={isConnecting}
                  className="w-full bg-primary text-primary-foreground hover:glow-purple"
                >
                  {isConnecting ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Wifi className="h-4 w-4 mr-2" />
                  )}
                  {isConnecting ? "Connecting..." : "Connect to OBS"}
                </Button>
              </div>

              {/* OBS Setup Instructions */}
              <div className="pt-4 border-t border-border/50">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
                  <HelpCircle className="h-4 w-4" />
                  How to Enable OBS WebSocket
                </h4>
                <div className="space-y-3 text-xs text-muted-foreground">
                  <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                    <p className="font-medium text-foreground">OBS Studio 28+ (Built-in WebSocket)</p>
                    <ol className="list-decimal list-inside space-y-1 ml-2">
                      <li>Open OBS Studio</li>
                      <li>Go to <code className="px-1 py-0.5 rounded bg-muted">Tools</code> {">"} <code className="px-1 py-0.5 rounded bg-muted">WebSocket Server Settings</code></li>
                      <li>Check <code className="px-1 py-0.5 rounded bg-muted">Enable WebSocket Server</code></li>
                      <li>Set a password (recommended) or leave blank</li>
                      <li>Default port is <code className="px-1 py-0.5 rounded bg-muted">4455</code></li>
                      <li>Click <code className="px-1 py-0.5 rounded bg-muted">Apply</code></li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                    <p className="font-medium text-foreground">OBS Studio 27 and older</p>
                    <ol className="list-decimal list-inside space-y-1 ml-2">
                      <li>Download the <a href="https://github.com/obsproject/obs-websocket/releases" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">obs-websocket plugin</a></li>
                      <li>Install and restart OBS</li>
                      <li>Go to <code className="px-1 py-0.5 rounded bg-muted">Tools</code> {">"} <code className="px-1 py-0.5 rounded bg-muted">obs-websocket Settings</code></li>
                      <li>Enable the server and set a password</li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-lg bg-accent/10 border border-accent/30">
                    <p className="font-medium text-accent mb-1">Troubleshooting</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Make sure OBS is running before connecting</li>
                      <li>Check that the port matches (default: 4455)</li>
                      <li>If using a password, make sure it{"'"}s correct</li>
                      <li>Firewall may block WebSocket connections</li>
                    </ul>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* YouTube Tab */}
            <TabsContent value="youtube" className="space-y-4 mt-4">
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30">
                  <div className="flex items-start gap-3">
                    <Youtube className="h-6 w-6 text-destructive flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-foreground mb-1">YouTube Live Integration</h4>
                      <p className="text-xs text-muted-foreground">
                        Connect your YouTube account to view live chat and stream preview directly in the dashboard.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-muted-foreground">
                  <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <HelpCircle className="h-4 w-4" />
                    Setup Instructions
                  </h4>

                  <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                    <p className="font-medium text-foreground">Stream Preview Setup</p>
                    <ol className="list-decimal list-inside space-y-1.5 ml-2">
                      <li>Start your live stream on YouTube</li>
                      <li>Go to your stream watch page</li>
                      <li>Copy the URL (e.g., <code className="px-1 py-0.5 rounded bg-muted">youtube.com/watch?v=...</code>)</li>
                      <li>Click the settings icon on the video preview</li>
                      <li>Paste the URL and click Set</li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                    <p className="font-medium text-foreground">Live Chat (Requires API Key)</p>
                    <ol className="list-decimal list-inside space-y-1.5 ml-2">
                      <li>Go to <a href="https://console.developers.google.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Google Cloud Console</a></li>
                      <li>Create a new project or select existing</li>
                      <li>Enable the YouTube Data API v3</li>
                      <li>Create OAuth 2.0 credentials</li>
                      <li>Add the API key to your environment variables</li>
                    </ol>
                  </div>

                  <a
                    href="https://studio.youtube.com/channel/UC/livestreaming"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-destructive text-destructive-foreground text-sm font-medium hover:bg-destructive/90"
                  >
                    <Youtube className="h-4 w-4" />
                    Open YouTube Studio
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </TabsContent>

            {/* Nest Hub Tab */}
            <TabsContent value="nesthub" className="space-y-4 mt-4">
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-accent/10 border border-accent/30">
                  <div className="flex items-start gap-3">
                    <Monitor className="h-6 w-6 text-accent flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-foreground mb-1">Nest Hub / Smart Display Control</h4>
                      <p className="text-xs text-muted-foreground">
                        Use your Nest Hub or any smart display as a secondary control surface for quick actions.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                    Nest Hub URL
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      value={nestHubUrl}
                      readOnly
                      className="flex-1 bg-muted/50 border-border font-mono text-xs"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleCopyNestHubUrl}
                      className="border-border"
                    >
                      {isCopied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-muted-foreground">
                  <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <HelpCircle className="h-4 w-4" />
                    Setup Methods
                  </h4>

                  <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                    <p className="font-medium text-foreground">Method 1: Cast from Desktop (Recommended)</p>
                    <ol className="list-decimal list-inside space-y-1.5 ml-2">
                      <li>Click &quot;Open Nest Hub&quot; button in the header</li>
                      <li>A popup window will open with the Nest Hub interface</li>
                      <li>Drag this window to your Nest Hub screen or secondary display</li>
                      <li>Press F11 for fullscreen mode</li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                    <p className="font-medium text-foreground">Method 2: Direct Access on Nest Hub</p>
                    <ol className="list-decimal list-inside space-y-1.5 ml-2">
                      <li>On your Nest Hub, say &quot;Hey Google, open Chrome&quot;</li>
                      <li>Navigate to the URL shown above</li>
                      <li>Bookmark the page for quick access</li>
                      <li>Buttons are touch-optimized for smart displays</li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-lg bg-muted/20 space-y-2">
                    <p className="font-medium text-foreground">Method 3: Android/iOS Device</p>
                    <ol className="list-decimal list-inside space-y-1.5 ml-2">
                      <li>Open the URL on your phone/tablet browser</li>
                      <li>Add to home screen for app-like experience</li>
                      <li>Use as a wireless control surface</li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-lg bg-primary/10 border border-primary/30">
                    <p className="font-medium text-primary mb-1">Real-Time Sync</p>
                    <p>All button presses on the Nest Hub are synced in real-time with the desktop dashboard. Both devices can control OBS scenes and trigger actions simultaneously.</p>
                  </div>
                </div>

                <Button
                  onClick={handleOpenNestHub}
                  className="w-full bg-primary text-primary-foreground hover:glow-purple"
                >
                  <Cast className="h-4 w-4 mr-2" />
                  Open Nest Hub Interface
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  )
}
