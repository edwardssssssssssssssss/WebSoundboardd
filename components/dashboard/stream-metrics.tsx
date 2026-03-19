"use client"

import { cn } from "@/lib/utils"
import { Users, Activity, AlertTriangle, Gauge } from "lucide-react"

interface Metric {
  label: string
  value: string | number
  icon: React.ReactNode
  status?: "good" | "warning" | "critical"
}

interface StreamMetricsProps {
  viewers?: number
  bitrate?: string
  droppedFrames?: number
  fps?: number
  className?: string
}

export function StreamMetrics({
  viewers = 1247,
  bitrate = "6000 kbps",
  droppedFrames = 0,
  fps = 60,
  className,
}: StreamMetricsProps) {
  const metrics: Metric[] = [
    {
      label: "Viewers",
      value: viewers.toLocaleString(),
      icon: <Users className="h-4 w-4" />,
      status: "good",
    },
    {
      label: "Bitrate",
      value: bitrate,
      icon: <Activity className="h-4 w-4" />,
      status: parseInt(bitrate) >= 5000 ? "good" : parseInt(bitrate) >= 3000 ? "warning" : "critical",
    },
    {
      label: "Dropped",
      value: droppedFrames,
      icon: <AlertTriangle className="h-4 w-4" />,
      status: droppedFrames === 0 ? "good" : droppedFrames < 10 ? "warning" : "critical",
    },
    {
      label: "FPS",
      value: fps,
      icon: <Gauge className="h-4 w-4" />,
      status: fps >= 58 ? "good" : fps >= 50 ? "warning" : "critical",
    },
  ]

  const statusColors = {
    good: "text-accent",
    warning: "text-chart-4",
    critical: "text-destructive",
  }

  return (
    <div
      className={cn(
        "grid grid-cols-4 gap-3 p-3 rounded-xl bg-card/50 border border-border/50",
        className
      )}
    >
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className="flex flex-col items-center gap-1 p-2 rounded-lg bg-muted/30"
        >
          <div className={cn("flex items-center gap-1.5", statusColors[metric.status || "good"])}>
            {metric.icon}
            <span className="text-lg font-bold font-mono">{metric.value}</span>
          </div>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
            {metric.label}
          </span>
        </div>
      ))}
    </div>
  )
}
