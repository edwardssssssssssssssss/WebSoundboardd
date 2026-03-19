import type { Metadata, Viewport } from "next"

export const metadata: Metadata = {
  title: "StreamDeck - Nest Hub Control",
  description: "Touch-optimized streaming control surface for Google Nest Hub",
}

export const viewport: Viewport = {
  width: 1024,
  height: 600,
  initialScale: 1,
  userScalable: false,
  themeColor: "#0a0a14",
}

export default function NestHubLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="w-screen h-screen overflow-hidden bg-background">
      {children}
    </div>
  )
}
