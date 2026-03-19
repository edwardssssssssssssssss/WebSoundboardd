"use client"

import { useState, useEffect, useCallback } from "react"

const YOUTUBE_CLIENT_ID = process.env.NEXT_PUBLIC_YOUTUBE_CLIENT_ID || ""
const YOUTUBE_SCOPES = [
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/youtube.force-ssl",
].join(" ")

interface YouTubeAuthState {
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

export function useYouTubeAuth() {
  const [state, setState] = useState<YouTubeAuthState>({
    accessToken: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  })

  // Load saved token on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("youtube_access_token")
    const tokenExpiry = localStorage.getItem("youtube_token_expiry")
    
    if (savedToken && tokenExpiry) {
      const expiryTime = parseInt(tokenExpiry, 10)
      if (Date.now() < expiryTime) {
        setState({
          accessToken: savedToken,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        })
        return
      } else {
        // Token expired, clear it
        localStorage.removeItem("youtube_access_token")
        localStorage.removeItem("youtube_token_expiry")
      }
    }
    
    setState((prev) => ({ ...prev, isLoading: false }))
  }, [])

  // Handle OAuth callback
  useEffect(() => {
    const handleCallback = () => {
      const hash = window.location.hash.substring(1)
      const params = new URLSearchParams(hash)
      const accessToken = params.get("access_token")
      const expiresIn = params.get("expires_in")

      if (accessToken) {
        const expiryTime = Date.now() + parseInt(expiresIn || "3600", 10) * 1000
        
        localStorage.setItem("youtube_access_token", accessToken)
        localStorage.setItem("youtube_token_expiry", expiryTime.toString())
        
        setState({
          accessToken,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        })

        // Clean up URL
        window.history.replaceState({}, document.title, window.location.pathname)
      }

      const error = params.get("error")
      if (error) {
        setState((prev) => ({
          ...prev,
          error: `Authentication failed: ${error}`,
          isLoading: false,
        }))
      }
    }

    handleCallback()
  }, [])

  // Initiate OAuth flow
  const signIn = useCallback(() => {
    if (!YOUTUBE_CLIENT_ID) {
      setState((prev) => ({
        ...prev,
        error: "YouTube Client ID not configured. Please add NEXT_PUBLIC_YOUTUBE_CLIENT_ID to your environment variables.",
      }))
      return
    }

    const redirectUri = window.location.origin + window.location.pathname
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth")
    
    authUrl.searchParams.set("client_id", YOUTUBE_CLIENT_ID)
    authUrl.searchParams.set("redirect_uri", redirectUri)
    authUrl.searchParams.set("response_type", "token")
    authUrl.searchParams.set("scope", YOUTUBE_SCOPES)
    authUrl.searchParams.set("include_granted_scopes", "true")
    authUrl.searchParams.set("prompt", "consent")

    window.location.href = authUrl.toString()
  }, [])

  // Sign out
  const signOut = useCallback(() => {
    localStorage.removeItem("youtube_access_token")
    localStorage.removeItem("youtube_token_expiry")
    
    setState({
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    })
  }, [])

  return {
    ...state,
    signIn,
    signOut,
  }
}
