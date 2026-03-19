"use client"

import { StreamDeckButton, type StreamDeckButtonConfig } from "./stream-deck-button"
import { cn } from "@/lib/utils"

interface StreamDeckGridProps {
  buttons: StreamDeckButtonConfig[]
  columns?: number
  rows?: number
  onButtonPress?: (id: string) => void
  onButtonSelect?: (id: string) => void
  selectedButtonId?: string | null
  buttonSize?: "sm" | "md" | "lg"
  currentScene?: string
  className?: string
}

export function StreamDeckGrid({
  buttons,
  columns = 8,
  rows = 4,
  onButtonPress,
  onButtonSelect,
  selectedButtonId,
  buttonSize = "md",
  currentScene,
  className,
}: StreamDeckGridProps) {
  const totalSlots = columns * rows
  
  // Fill empty slots
  const gridButtons: StreamDeckButtonConfig[] = Array.from({ length: totalSlots }, (_, index) => {
    const existingButton = buttons.find((b) => b.id === `button-${index}`) || buttons[index]
    if (existingButton) return existingButton
    return {
      id: `button-${index}`,
      title: "",
      isEmpty: true,
    }
  })

  return (
    <div
      className={cn(
        "grid gap-2 p-4 rounded-xl",
        "bg-dark-base/50 border border-border/50 border-glow",
        className
      )}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
      }}
    >
      {gridButtons.map((button) => (
        <StreamDeckButton
          key={button.id}
          config={button}
          onPress={onButtonPress}
          onSelect={onButtonSelect}
          isSelected={selectedButtonId === button.id}
          isActive={button.actionType === "obs-scene" && button.actionPayload === currentScene}
          size={buttonSize}
        />
      ))}
    </div>
  )
}
