// YouTube Live Streaming API Service
// Requires YouTube Data API v3 credentials

export interface YouTubeLiveBroadcast {
  id: string
  title: string
  description: string
  status: "created" | "ready" | "testing" | "live" | "complete"
  liveChatId: string
  concurrentViewers: number
  thumbnailUrl?: string
}

export interface YouTubeChatMessage {
  id: string
  authorDisplayName: string
  authorProfileImageUrl: string
  messageText: string
  publishedAt: string
  isChatOwner: boolean
  isChatModerator: boolean
  isChatSponsor: boolean
}

export interface YouTubeStreamHealth {
  status: string
  configurationIssues: string[]
  frameRate?: number
  ingestionType?: string
  resolution?: string
}

class YouTubeService {
  private apiKey: string
  private accessToken: string | null = null
  private pollingInterval: NodeJS.Timeout | null = null
  private chatPollingInterval: NodeJS.Timeout | null = null

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY || ""
  }

  setAccessToken(token: string) {
    this.accessToken = token
  }

  // Get active live broadcast
  async getActiveBroadcast(): Promise<YouTubeLiveBroadcast | null> {
    if (!this.accessToken) {
      throw new Error("YouTube access token not set. Please authenticate first.")
    }

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status,statistics,contentDetails&broadcastStatus=active&mine=true`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: "application/json",
          },
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to fetch broadcast")
      }

      const data = await response.json()
      
      if (!data.items || data.items.length === 0) {
        return null
      }

      const broadcast = data.items[0]
      return {
        id: broadcast.id,
        title: broadcast.snippet.title,
        description: broadcast.snippet.description,
        status: broadcast.status.lifeCycleStatus,
        liveChatId: broadcast.snippet.liveChatId,
        concurrentViewers: parseInt(broadcast.statistics?.concurrentViewers || "0", 10),
        thumbnailUrl: broadcast.snippet.thumbnails?.high?.url,
      }
    } catch (error) {
      console.error("[YouTubeService] Error fetching broadcast:", error)
      throw error
    }
  }

  // Get live chat messages
  async getChatMessages(liveChatId: string, pageToken?: string): Promise<{
    messages: YouTubeChatMessage[]
    nextPageToken: string
    pollingIntervalMillis: number
  }> {
    if (!this.accessToken) {
      throw new Error("YouTube access token not set")
    }

    const url = new URL("https://www.googleapis.com/youtube/v3/liveChat/messages")
    url.searchParams.set("liveChatId", liveChatId)
    url.searchParams.set("part", "snippet,authorDetails")
    url.searchParams.set("maxResults", "200")
    if (pageToken) {
      url.searchParams.set("pageToken", pageToken)
    }

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || "Failed to fetch chat messages")
    }

    const data = await response.json()

    return {
      messages: data.items.map((item: any) => ({
        id: item.id,
        authorDisplayName: item.authorDetails.displayName,
        authorProfileImageUrl: item.authorDetails.profileImageUrl,
        messageText: item.snippet.displayMessage,
        publishedAt: item.snippet.publishedAt,
        isChatOwner: item.authorDetails.isChatOwner,
        isChatModerator: item.authorDetails.isChatModerator,
        isChatSponsor: item.authorDetails.isChatSponsor,
      })),
      nextPageToken: data.nextPageToken,
      pollingIntervalMillis: data.pollingIntervalMillis,
    }
  }

  // Send chat message
  async sendChatMessage(liveChatId: string, messageText: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error("YouTube access token not set")
    }

    const response = await fetch(
      "https://www.googleapis.com/youtube/v3/liveChat/messages?part=snippet",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          snippet: {
            liveChatId,
            type: "textMessageEvent",
            textMessageDetails: {
              messageText,
            },
          },
        }),
      }
    )

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || "Failed to send message")
    }
  }

  // Get stream health
  async getStreamHealth(streamId: string): Promise<YouTubeStreamHealth> {
    if (!this.accessToken) {
      throw new Error("YouTube access token not set")
    }

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/liveStreams?part=status,cdn&id=${streamId}`,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          Accept: "application/json",
        },
      }
    )

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || "Failed to fetch stream health")
    }

    const data = await response.json()
    const stream = data.items?.[0]

    return {
      status: stream?.status?.streamStatus || "unknown",
      configurationIssues: stream?.status?.healthStatus?.configurationIssues || [],
      frameRate: stream?.cdn?.frameRate,
      ingestionType: stream?.cdn?.ingestionType,
      resolution: stream?.cdn?.resolution,
    }
  }

  // Generate YouTube embed URL for live stream
  getEmbedUrl(videoId: string, autoplay = true): string {
    const params = new URLSearchParams({
      autoplay: autoplay ? "1" : "0",
      modestbranding: "1",
      rel: "0",
      enablejsapi: "1",
      origin: typeof window !== "undefined" ? window.location.origin : "",
    })
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`
  }

  // Start polling for chat messages
  startChatPolling(
    liveChatId: string,
    onMessages: (messages: YouTubeChatMessage[]) => void,
    onError?: (error: Error) => void
  ): void {
    let pageToken: string | undefined
    let pollInterval = 5000 // Default 5 seconds

    const poll = async () => {
      try {
        const result = await this.getChatMessages(liveChatId, pageToken)
        pageToken = result.nextPageToken
        pollInterval = result.pollingIntervalMillis
        
        if (result.messages.length > 0) {
          onMessages(result.messages)
        }
      } catch (error) {
        onError?.(error as Error)
      }

      // Schedule next poll
      this.chatPollingInterval = setTimeout(poll, pollInterval)
    }

    poll()
  }

  stopChatPolling(): void {
    if (this.chatPollingInterval) {
      clearTimeout(this.chatPollingInterval)
      this.chatPollingInterval = null
    }
  }
}

export const youtubeService = new YouTubeService()
