"use client"

import { useState, useEffect } from "react"
import { type StreamDeckButtonConfig, type ActionType } from "./stream-deck-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { X, Upload, Play, RotateCcw, Save } from "lucide-react"
import { cn } from "@/lib/utils"

interface ButtonConfigPanelProps {
  button: StreamDeckButtonConfig | null
  onSave: (config: StreamDeckButtonConfig) => void
  onClose: () => void
  className?: string
}

const actionTypes: { value: ActionType; label: string }[] = [
  { value: "soundboard-local", label: "Soundboard (Local File)" },
  { value: "soundboard-url", label: "Soundboard (URL)" },
  { value: "overlay-image", label: "Overlay (Image)" },
  { value: "overlay-video", label: "Overlay (Video)" },
  { value: "obs-scene", label: "OBS Scene Switch" },
]

const presetColors = [
  "oklch(0.65 0.3 300)", // Purple
  "oklch(0.8 0.2 195)",  // Cyan
  "oklch(0.7 0.25 330)", // Pink
  "oklch(0.75 0.2 140)", // Green
  "oklch(0.75 0.2 60)",  // Yellow
  "oklch(0.65 0.2 25)",  // Red
]

export function ButtonConfigPanel({
  button,
  onSave,
  onClose,
  className,
}: ButtonConfigPanelProps) {
  const [title, setTitle] = useState("")
  const [iconUrl, setIconUrl] = useState("")
  const [glowColor, setGlowColor] = useState(presetColors[0])
  const [actionType, setActionType] = useState<ActionType>("soundboard-local")
  const [actionPayload, setActionPayload] = useState("")

  useEffect(() => {
    if (button) {
      setTitle(button.title || "")
      setIconUrl(button.iconUrl || "")
      setGlowColor(button.glowColor || presetColors[0])
      setActionType(button.actionType || "soundboard-local")
      setActionPayload(button.actionPayload || "")
    }
  }, [button])

  if (!button) return null

  const handleSave = () => {
    onSave({
      ...button,
      title,
      iconUrl: iconUrl || undefined,
      glowColor,
      actionType,
      actionPayload,
      isEmpty: false,
    })
  }

  const handleReset = () => {
    setTitle("")
    setIconUrl("")
    setGlowColor(presetColors[0])
    setActionType("soundboard-local")
    setActionPayload("")
  }

  const handleTest = () => {
    if (actionType === "soundboard-local" || actionType === "soundboard-url") {
      if (actionPayload) {
        const audio = new Audio(actionPayload)
        audio.play().catch(console.error)
      }
    }
  }

  return (
    <div
      className={cn(
        "p-4 rounded-xl bg-card border border-border border-glow",
        "flex flex-col gap-4",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neon-purple text-glow-purple uppercase tracking-wider">
          Configure Button
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="h-6 w-6 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-4">
        {/* Button Title */}
        <div className="space-y-2">
          <Label htmlFor="title" className="text-xs text-muted-foreground uppercase tracking-wide">
            Button Title
          </Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter title..."
            className="bg-muted/50 border-border focus:border-primary focus:glow-purple"
          />
        </div>

        {/* Action Type */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground uppercase tracking-wide">
            Action Type
          </Label>
          <Select value={actionType} onValueChange={(v) => setActionType(v as ActionType)}>
            <SelectTrigger className="bg-muted/50 border-border focus:border-primary">
              <SelectValue placeholder="Select action..." />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border">
              {actionTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Asset URL / File */}
        {actionType !== "obs-scene" && (
          <div className="space-y-2">
            <Label htmlFor="payload" className="text-xs text-muted-foreground uppercase tracking-wide">
              {actionType.includes("local") ? "File Path" : "Asset URL"}
            </Label>
            <div className="flex gap-2">
              <Input
                id="payload"
                value={actionPayload}
                onChange={(e) => setActionPayload(e.target.value)}
                placeholder={actionType.includes("local") ? "Select file..." : "Enter URL..."}
                className="flex-1 bg-muted/50 border-border focus:border-primary"
              />
              {actionType.includes("local") && (
                <Button
                  variant="outline"
                  size="icon"
                  className="border-border hover:border-primary hover:bg-primary/10"
                >
                  <Upload className="h-4 w-4" />
                </Button>
              )}
            </div>
            {(actionType.includes("soundboard") || actionType.includes("overlay")) && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleTest}
                className="w-full mt-2 border-accent text-accent hover:bg-accent/10 hover:glow-cyan"
              >
                <Play className="h-4 w-4 mr-2" />
                Test
              </Button>
            )}
          </div>
        )}

        {/* OBS Scene */}
        {actionType === "obs-scene" && (
          <div className="space-y-2">
            <Label htmlFor="scene" className="text-xs text-muted-foreground uppercase tracking-wide">
              Scene Name
            </Label>
            <Input
              id="scene"
              value={actionPayload}
              onChange={(e) => setActionPayload(e.target.value)}
              placeholder="Enter OBS scene name..."
              className="bg-muted/50 border-border focus:border-primary"
            />
          </div>
        )}

        {/* Icon URL */}
        <div className="space-y-2">
          <Label htmlFor="iconUrl" className="text-xs text-muted-foreground uppercase tracking-wide">
            Icon URL (optional)
          </Label>
          <Input
            id="iconUrl"
            value={iconUrl}
            onChange={(e) => setIconUrl(e.target.value)}
            placeholder="https://... or preset name"
            className="bg-muted/50 border-border focus:border-primary"
          />
          <p className="text-[10px] text-muted-foreground">
            Presets: volume, image, video, layers, settings, mic, music, camera, play, pause, skip, chat, zap, monitor
          </p>
        </div>

        {/* Glow Color */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground uppercase tracking-wide">
            Glow Color
          </Label>
          <div className="flex gap-2">
            {presetColors.map((color) => (
              <button
                key={color}
                onClick={() => setGlowColor(color)}
                className={cn(
                  "w-8 h-8 rounded-full transition-all",
                  glowColor === color && "ring-2 ring-offset-2 ring-offset-background ring-foreground scale-110"
                )}
                style={{
                  backgroundColor: color,
                  boxShadow: `0 0 15px ${color}`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2 border-t border-border/50">
        <Button
          variant="outline"
          onClick={handleReset}
          className="flex-1 border-muted-foreground/30 hover:border-destructive hover:text-destructive"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset
        </Button>
        <Button
          onClick={handleSave}
          className="flex-1 bg-primary text-primary-foreground hover:glow-purple"
        >
          <Save className="h-4 w-4 mr-2" />
          Save
        </Button>
      </div>
    </div>
  )
}
