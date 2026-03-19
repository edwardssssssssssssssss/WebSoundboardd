import type { Metadata, Viewport } from "next"
import "./overlay.css"

export const metadata: Metadata = {
  title: "StreamDeck Pro - OBS Overlay",
  description: "Browser source overlay for OBS Studio",
}

export const viewport: Viewport = {
  themeColor: "transparent",
  colorScheme: "dark",
}

export default function OBSOverlayLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="overlay-html">
      <body className="overlay-body">
        {children}
      </body>
    </html>
  )
}
