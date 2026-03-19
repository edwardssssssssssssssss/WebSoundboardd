"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import {
  Volume2,
  Image,
  Video,
  Layers,
  Settings,
  Mic,
  Music,
  Camera,
  Play,
  Pause,
  SkipForward,
  MessageSquare,
  Zap,
  Monitor,
  type LucideIcon,
} from "lucide-react"

export type ActionType = "soundboard-local" | "soundboard-url" | "overlay-image" | "overlay-video" | "obs-scene"

export interface StreamDeckButtonConfig {
  id: string
  title: string
  iconUrl?: string
  icon?: LucideIcon
  glowColor?: string
  actionType?: ActionType
  actionPayload?: string
  isEmpty?: boolean
}

interface StreamDeckButtonProps {
  config: StreamDeckButtonConfig
  onPress?: (id: string) => void
  onSelect?: (id: string) => void
  isSelected?: boolean
  isActive?: boolean
  size?: "sm" | "md" | "lg"
}

const iconMap: Record<string, LucideIcon> = {
  volume: Volume2,
  image: Image,
  video: Video,
  layers: Layers,
  settings: Settings,
  mic: Mic,
  music: Music,
  camera: Camera,
  play: Play,
  pause: Pause,
  skip: SkipForward,
  chat: MessageSquare,
  zap: Zap,
  monitor: Monitor,
}

export function StreamDeckButton({
  config,
  onPress,
  onSelect,
  isSelected = false,
  isActive = false,
  size = "md",
}: StreamDeckButtonProps) {
  const [isPressed, setIsPressed] = useState(false)
  
  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-20 h-20",
    lg: "w-24 h-24",
  }
  
  const iconSizes = {
    sm: 20,
    md: 24,
    lg: 32,
  }
  
  const glowStyle = config.glowColor
    ? { "--button-glow": config.glowColor } as React.CSSProperties
    : {}
  
  const IconComponent = config.icon || (config.iconUrl && iconMap[config.iconUrl]) || Zap

  const handleMouseDown = () => {
    setIsPressed(true)
    onPress?.(config.id)
  }

  const handleMouseUp = () => {
    setIsPressed(false)
  }

  const handleClick = () => {
    onSelect?.(config.id)
  }

  if (config.isEmpty) {
    return (
      <button
        onClick={handleClick}
        className={cn(
          sizeClasses[size],
          "relative rounded-lg border border-border/30 bg-muted/20",
          "transition-all duration-200 hover:border-primary/50 hover:bg-muted/40",
          "flex items-center justify-center cursor-pointer",
          isSelected && "ring-2 ring-primary border-primary"
        )}
      >
        <span className="text-muted-foreground/50 text-xs">+</span>
      </button>
    )
  }

  return (
    <button
      onMouseDown={handleMouseDown}
      onTouchStart={handleMouseDown}
      onMouseUp={handleMouseUp}
      onTouchEnd={() => {
        handleMouseUp()
        handleClick()
      }}
      onMouseLeave={() => setIsPressed(false)}
      onClick={handleClick}
      style={glowStyle}
      className={cn(
        sizeClasses[size],
        "relative rounded-lg border-2 transition-all duration-150",
        "flex flex-col items-center justify-center gap-1 p-2 cursor-pointer",
        "bg-card/80 backdrop-blur-sm",
        // Default glow
        !config.glowColor && "border-primary/60 hover:border-primary hover:glow-purple",
        // Custom glow color via CSS variable
        config.glowColor && "border-[var(--button-glow)]",
        // Pressed state
        isPressed && "scale-95 brightness-125",
        !isPressed && "hover:scale-[1.02]",
        // Selected state
        isSelected && "ring-2 ring-accent ring-offset-2 ring-offset-background",
        // Active state (current OBS scene)
        isActive && "ring-2 ring-accent border-accent bg-accent/20",
        // Active glow effect
        "shadow-[0_0_10px_var(--button-glow,oklch(0.65_0.3_300/0.4))]",
        "hover:shadow-[0_0_20px_var(--button-glow,oklch(0.65_0.3_300/0.6))]",
        isPressed && "shadow-[0_0_30px_var(--button-glow,oklch(0.65_0.3_300/0.8)),inset_0_0_20px_var(--button-glow,oklch(0.65_0.3_300/0.3))]"
      )}
    >
      {config.iconUrl && !iconMap[config.iconUrl] ? (
        <img
          src={config.iconUrl}
          alt={config.title}
          className={cn(
            "object-contain",
            size === "sm" && "w-5 h-5",
            size === "md" && "w-6 h-6",
            size === "lg" && "w-8 h-8"
          )}
        />
      ) : (
        <IconComponent
          size={iconSizes[size]}
          className={cn(
            "transition-all duration-150",
            config.glowColor ? "text-[var(--button-glow)]" : "text-neon-purple",
            isPressed && "text-glow-purple"
          )}
        />
      )}
      <span
        className={cn(
          "text-[10px] font-medium text-foreground/90 text-center leading-tight truncate w-full",
          size === "sm" && "text-[8px]",
          size === "lg" && "text-xs"
        )}
      >
        {config.title}
      </span>
    </button>
  )
}
