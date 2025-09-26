"use client"
import { useEffect, useRef, useState } from "react"
import React from "react"

import { useRouter } from "next/navigation"
import { useInitialQuery } from "@/context/InitialQueryContext"
import { useChatSettings } from "@/context/ChatSettingsContext"
import { useAuth } from "@/components/auth/auth-provider"
import { UserAvatar } from "@/components/auth/user-avatar"
import { useChat } from "@ai-sdk/react"
import { MoreVertical, Mail, Github, Info, HelpCircle, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { LoginModal } from "@/components/auth/login-modal"
import { SearchInput, getModelInfo } from "@/components/search-input"
import { getProviderLogo, getModelLogo } from "@/components/model-logos"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet-right"
import { useParams } from "next/navigation"
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'
import { Citation } from "@/components/citation"

// Add type definition for message with model info
interface MessageWithModelInfo {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt?: Date
  model_name?: string
  model_provider?: string
  web_search_used?: boolean
  citations?: Array<{
    url: string
    title: string
    content: string
    score?: number
  }>
}

// Markdown renderer with syntax highlighting and citation support
const renderMarkdown = (text: string, citations?: Array<{ url: string; title: string; content: string; score?: number }>) => {
  // Function to process text and replace citation patterns
  const processTextWithCitations = (text: string) => {
    if (!citations || citations.length === 0) {
      return text
    }

    // Replace citation patterns like [1], [2], etc. with Citation components
    const citationRegex = /\[(\d+)\]/g
    const parts: (string | React.ReactElement)[] = []
    let lastIndex = 0
    let match

    while ((match = citationRegex.exec(text)) !== null) {
      // Add text before the citation
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index))
      }

      const citationIndex = parseInt(match[1]) - 1 // Citations are 1-indexed in text, 0-indexed in array
      const citation = citations[citationIndex]

      if (citation) {
        parts.push(
          <Citation
            key={`citation-${citationIndex}-${match.index}`}
            citation={citation}
            index={citationIndex}
          />
        )
      } else {
        // If citation not found, keep the original text
        parts.push(match[0])
      }

      lastIndex = citationRegex.lastIndex
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex))
    }

    return parts.length > 0 ? parts : text
  }

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
      components={{
        // Custom styling for headers
        h1: ({ children }) => <h1 className="text-2xl font-bold mb-4 mt-6 first:mt-0">{children}</h1>,
        h2: ({ children }) => <h2 className="text-xl font-bold mb-3 mt-5 first:mt-0">{children}</h2>,
        h3: ({ children }) => <h3 className="text-lg font-bold mb-2 mt-4 first:mt-0">{children}</h3>,
        h4: ({ children }) => <h4 className="text-base font-bold mb-2 mt-3 first:mt-0">{children}</h4>,
        h5: ({ children }) => <h5 className="text-sm font-bold mb-1 mt-2 first:mt-0">{children}</h5>,
        h6: ({ children }) => <h6 className="text-xs font-bold mb-1 mt-2 first:mt-0">{children}</h6>,
        // Custom styling for code blocks
        code: (props: { inline?: boolean; className?: string; children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>) => {
          const { inline, className, children, ...rest } = props
          return (
            <code className={`bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-sm ${className || ''}`} {...rest}>
              {children}
            </code>
          )
        },
        // Custom styling for lists
        ul: ({ children }) => <ul className="list-disc list-inside mb-4 space-y-1">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal list-inside mb-4 space-y-1">{children}</ol>,
        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
        // Custom styling for blockquotes
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-gray-300 dark:border-gray-600 pl-4 italic my-4 text-gray-700 dark:text-gray-300">
            {children}
          </blockquote>
        ),
        // Custom styling for paragraphs
        p: ({ children }) => {
          // Process citations in paragraph text
          const processedChildren = React.Children.map(children, (child) => {
            if (typeof child === 'string') {
              return processTextWithCitations(child)
            }
            return child
          })
          return <p className="mb-4 leading-relaxed">{processedChildren}</p>
        },
        // Custom styling for links
        a: ({ children, href }) => (
          <a href={href} className="text-blue-600 dark:text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  )
}

export default function Chat() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { initialQuery, setInitialQuery } = useInitialQuery()
  const { selectedModel, webSearchEnabled, setSettings } = useChatSettings()
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const chatBottomRef = useRef<HTMLDivElement>(null)
  const [isEllipsisOpen, setIsEllipsisOpen] = useState(false)
  const [chatData, setChatData] = useState<{ id: string; title: string } | null>(null)
  const [loadingChat, setLoadingChat] = useState(true)
  const [initialMessageSent, setInitialMessageSent] = useState(false)
  const [lastUserMessageCount, setLastUserMessageCount] = useState(0)
  const [currentStreamingSettings, setCurrentStreamingSettings] = useState<{
    model: string
    webSearch: boolean
  } | null>(null)
  // Track the settings used for each turn to display during streaming
  const [turnSettings, setTurnSettings] = useState<Map<number, { model: string; webSearch: boolean }>>(new Map())
  const params = useParams()

  console.log("🎯 Chat component rendered")
  console.log("📝 Initial query:", initialQuery)
  console.log("👤 User:", user?.email || "Not logged in")
  console.log("🆔 Chat ID:", params.id)
  console.log("⚙️ Current settings:", { model: selectedModel, webSearch: webSearchEnabled })

  const { messages, input, handleInputChange, handleSubmit, isLoading, append, error, setMessages, reload } = useChat({
    api: "/api/chat",
    body: {
      chatId: params.id,
      webSearch: webSearchEnabled,
      model: selectedModel,
    },
    onFinish: async (message) => {
      console.log("✅ Chat finished with message:", message)
      // Clear streaming settings when response is complete
      setCurrentStreamingSettings(null)

      // Fetch updated messages to get citations that were saved after streaming
      try {
        const response = await fetch(`/api/chat/${params.id}`, {
          credentials: "include",
          headers: {
            "Cache-Control": "no-cache",
          },
        })
        if (response.ok) {
          const data = await response.json()
          if (data.messages) {
            console.log("📨 Updating messages with citations after streaming")
            setMessages(data.messages)
          }
        }
      } catch (error) {
        console.error("❌ Error fetching updated messages for citations:", error)
      }

      // Scroll to bottom when response is complete
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" })
    },
    onError: (error) => {
      console.error("❌ Chat error:", error)
      // Clear streaming settings on error
      setCurrentStreamingSettings(null)
    },
    onResponse: (response) => {
      console.log("📡 Chat response received:", response.status, response.statusText)
    },
  })

  console.log("💬 Current messages:", messages)
  console.log("⏳ Is loading:", isLoading)
  console.log("❌ Error:", error)

  // Track user message count to detect when we need to show skeleton for assistant response
  const userMessageCount = messages.filter((m) => m.role === "user").length

  // Update last user message count when it changes
  useEffect(() => {
    if (userMessageCount > lastUserMessageCount) {
      setLastUserMessageCount(userMessageCount)
    }
  }, [userMessageCount, lastUserMessageCount])

  // Load existing chat and messages when component mounts
  useEffect(() => {
    const loadChatData = async () => {
      // Don't proceed if auth is still loading
      if (loading) {
        console.log("⏳ Authentication still loading, waiting...")
        return
      }

      // Don't proceed if no user (they'll see the login required state)
      if (!user) {
        console.log("👤 No user found, skipping chat data load")
        setLoadingChat(false)
        return
      }

      // Don't proceed if no chat ID
      if (!params.id) {
        console.log("🆔 No chat ID provided")
        setLoadingChat(false)
        return
      }

      try {
        console.log("🔄 Loading chat data for:", params.id, "user:", user.email)

        // Add a small delay to ensure auth cookies are properly set
        await new Promise((resolve) => setTimeout(resolve, 100))

        const response = await fetch(`/api/chat/${params.id}`, {
          credentials: "include",
          headers: {
            "Cache-Control": "no-cache",
          },
        })

        console.log("📡 Chat API response:", response.status, response.statusText)

        if (!response.ok) {
          if (response.status === 401) {
            console.warn("⚠️ Authentication failed, but user exists. Retrying in 500ms...")
            // Retry once after a short delay for auth to settle
            await new Promise((resolve) => setTimeout(resolve, 500))

            const retryResponse = await fetch(`/api/chat/${params.id}`, {
              credentials: "include",
              headers: {
                "Cache-Control": "no-cache",
              },
            })

            if (!retryResponse.ok) {
              if (retryResponse.status === 401) {
                console.error("❌ Authentication still failing after retry")
                setLoadingChat(false)
                return
              }
              throw new Error(`Failed to load chat: ${retryResponse.status}`)
            }

            const retryData = await retryResponse.json()
            console.log("✅ Chat data loaded on retry:", retryData)
            setChatData(retryData.chat)

            if (retryData.messages && retryData.messages.length > 0) {
              console.log("📨 Setting existing messages:", retryData.messages.length)
              setMessages(retryData.messages)
              setInitialMessageSent(true)
              setLastUserMessageCount(retryData.messages.filter((m: any) => m.role === "user").length)

              // Build turn settings map from existing messages
              const newTurnSettings = new Map<number, { model: string; webSearch: boolean }>()
              retryData.messages.forEach((msg: any) => {
                if (msg.role === "user" && msg.model_name) {
                  const turnNumber = Math.ceil((retryData.messages.indexOf(msg) + 1) / 2)
                  newTurnSettings.set(turnNumber, {
                    model: msg.model_name,
                    webSearch: msg.web_search_used || false,
                  })
                }
              })
              setTurnSettings(newTurnSettings)

              // Set chat settings from database if user hasn't made changes
              const isDefaultSettings = selectedModel === "gpt-4o" && webSearchEnabled === false
              const lastMessage = retryData.messages[retryData.messages.length - 1]

              if (isDefaultSettings && lastMessage && lastMessage.model_name) {
                console.log("🔄 Setting chat settings from last message:", {
                  model: lastMessage.model_name,
                  webSearch: lastMessage.web_search_used || false,
                })
                setSettings(lastMessage.model_name, lastMessage.web_search_used || false)
              }
            }

            setLoadingChat(false)
            return
          }

          if (response.status === 404) {
            console.log("📝 Chat not found, will be created on first message")
            setLoadingChat(false)
            return
          }
          throw new Error(`Failed to load chat: ${response.status}`)
        }

        const data = await response.json()
        console.log("✅ Chat data loaded:", data)

        setChatData(data.chat)

        // Set existing messages if any
        if (data.messages && data.messages.length > 0) {
          console.log("📨 Setting existing messages:", data.messages.length)
          setMessages(data.messages)
          setInitialMessageSent(true) // Mark as sent since we have existing messages
          setLastUserMessageCount(data.messages.filter((m: any) => m.role === "user").length)

          // Build turn settings map from existing messages
          const newTurnSettings = new Map<number, { model: string; webSearch: boolean }>()
          data.messages.forEach((msg: any) => {
            if (msg.role === "user" && msg.model_name) {
              const turnNumber = Math.ceil((data.messages.indexOf(msg) + 1) / 2)
              newTurnSettings.set(turnNumber, {
                model: msg.model_name,
                webSearch: msg.web_search_used || false,
              })
            }
          })
          setTurnSettings(newTurnSettings)

          // Only set chat settings from database if user hasn't made any manual changes
          // Check if current settings are still defaults
          const isDefaultSettings = selectedModel === "gpt-4o" && webSearchEnabled === false
          const lastMessage = data.messages[data.messages.length - 1]

          if (isDefaultSettings && lastMessage && lastMessage.model_name) {
            console.log("🔄 Setting chat settings from last message (no user changes detected):", {
              model: lastMessage.model_name,
              webSearch: lastMessage.web_search_used || false,
            })
            setSettings(lastMessage.model_name, lastMessage.web_search_used || false)
          } else {
            console.log("👤 Keeping user's current settings:", {
              model: selectedModel,
              webSearch: webSearchEnabled,
            })
          }
        }
      } catch (error) {
        console.error("❌ Error loading chat data:", error)
      } finally {
        setLoadingChat(false)
      }
    }

    loadChatData()
  }, [user, loading, params.id, setMessages])

  // Send initial query when component mounts (only if no existing messages and user is authenticated)
  useEffect(() => {
    console.log(
      "🔄 Initial query effect - initialQuery:",
      initialQuery,
      "messages.length:",
      messages.length,
      "user:",
      !!user,
      "loadingChat:",
      loadingChat,
      "initialMessageSent:",
      initialMessageSent,
    )

    if (initialQuery && messages.length === 0 && user && !loadingChat && !initialMessageSent && !isLoading) {
      console.log("🚀 Sending initial query:", initialQuery)
      setInitialMessageSent(true) // Prevent duplicate sends

      // Store current settings for streaming display
      const currentTurnNumber = 1
      const settings = {
        model: selectedModel,
        webSearch: webSearchEnabled,
      }
      setCurrentStreamingSettings(settings)
      setTurnSettings((prev) => new Map(prev).set(currentTurnNumber, settings))

      // Use append to add the message and trigger the API call
      const messageContent = initialQuery.trim()
      console.log("📤 Using append to send message:", messageContent)

      // Clear the initial query to prevent re-sending
      setInitialQuery("")

      // The append function from useChat automatically handles the API call
      append(
        {
          role: "user",
          content: messageContent,
        },
        {
          body: {
            chatId: params.id,
            webSearch: webSearchEnabled,
            model: selectedModel,
          },
        },
      )
    }
  }, [
    initialQuery,
    messages.length,
    append,
    user,
    loadingChat,
    initialMessageSent,
    isLoading,
    setInitialQuery,
    selectedModel,
    webSearchEnabled,
  ])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    console.log("📜 Messages updated, scrolling to bottom")
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Close login modal when user logs in
  useEffect(() => {
    if (user && loginModalOpen) {
      console.log("✅ User logged in, closing login modal")
      setLoginModalOpen(false)
    }
  }, [user, loginModalOpen])

  // Custom submit handler that includes current settings
  const handleChatSubmit = (e: React.FormEvent, options?: any) => {
    // Calculate the turn number for this new message
    const currentTurnNumber = Math.ceil((messages.length + 1) / 2)

    // Store current settings for streaming display
    const settings = {
      model: selectedModel,
      webSearch: webSearchEnabled,
    }
    setCurrentStreamingSettings(settings)
    setTurnSettings((prev) => new Map(prev).set(currentTurnNumber, settings))

    console.log("📤 Submitting with current settings:", settings)

    // Create the body with current settings
    const requestBody = {
      chatId: params.id,
      webSearch: webSearchEnabled,
      model: selectedModel,
    }

    // Call handleSubmit with the body merged into options
    const updatedOptions = {
      ...options,
      body: {
        ...requestBody,
        ...(options?.body || {}),
      },
    }

    console.log("📤 Final request body:", updatedOptions.body)

    handleSubmit(e, updatedOptions)
  }

  // Helper function to get settings for a specific message
  const getMessageSettings = (message: any, messageIndex: number) => {
    // If message has stored model info, use that
    if (message.model_name) {
      return {
        model: message.model_name,
        webSearch: message.web_search_used || false,
      }
    }

    // Calculate turn number from message index
    const turnNumber = Math.ceil((messageIndex + 1) / 2)

    // If we're currently streaming and this is the current turn, use streaming settings
    if (isLoading && turnNumber === Math.ceil((messages.length + 1) / 2)) {
      return currentStreamingSettings || { model: selectedModel, webSearch: webSearchEnabled }
    }

    // Use stored turn settings
    return turnSettings.get(turnNumber) || { model: selectedModel, webSearch: webSearchEnabled }
  }

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="flex flex-col w-full max-w-2xl mx-auto stretch h-[100dvh]">
        <div className="flex-1 overflow-y-auto pb-36 pt-24">
          <div className="flex justify-center items-center h-full px-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    )
  }

  // Show login required state if no user
  if (!user) {
    return (
      <>
        <div className="flex flex-col w-full max-w-2xl mx-auto stretch h-[100dvh]">
          <div className="flex-1 overflow-y-auto pb-36 pt-24">
            <div className="flex justify-center items-center h-full px-4">
              <div className="text-center space-y-4">
                <div className="text-6xl mb-4">🔒</div>
                <h1 className="text-2xl font-bold">Authentication Required</h1>
                <p className="text-muted-foreground max-w-md">
                  You need to be logged in to access this chat. Please log in to continue your conversation.
                </p>
                <div className="space-y-2">
                  <Button onClick={() => setLoginModalOpen(true)} className="w-full">
                    Login to Continue
                  </Button>
                  <Button onClick={() => router.push("/")} variant="outline" className="w-full">
                    Go Home
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <LoginModal open={loginModalOpen} onOpenChange={setLoginModalOpen} />
      </>
    )
  }

  // Show skeleton while loading existing chat data (full page skeleton with form)
  if (loadingChat) {
    return (
      <div className="flex flex-col w-full stretch h-[100dvh]">
        <div className="flex-1 overflow-y-auto pb-36 pt-24">
          <div className="max-w-2xl mx-auto">
            {/* Skeleton for multiple user and assistant messages */}
            <div className="mb-8 px-4">
              <div className="flex justify-end">
                <div className="bg-secondary rounded-2xl px-4 py-3 max-w-[80%]">
                  <Skeleton className="h-4 w-48" />
                </div>
              </div>
            </div>

            <div className="mb-8 px-4">
              <div className="flex justify-start">
                <div className="w-full max-w-none space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[90%]" />
                  <Skeleton className="h-4 w-[75%]" />
                  <Skeleton className="h-4 w-[85%]" />
                </div>
              </div>
            </div>

            <div className="mb-8 px-4">
              <div className="flex justify-end">
                <div className="bg-secondary rounded-2xl px-4 py-3 max-w-[80%]">
                  <Skeleton className="h-4 w-64" />
                </div>
              </div>
            </div>

            <div className="mb-8 px-4">
              <div className="flex justify-start">
                <div className="w-full max-w-none space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[95%]" />
                  <Skeleton className="h-4 w-[80%]" />
                  <Skeleton className="h-4 w-[70%]" />
                  <Skeleton className="h-4 w-[60%]" />
                </div>
              </div>
            </div>

            <div className="mb-8 px-4">
              <div className="flex justify-end">
                <div className="bg-secondary rounded-2xl px-4 py-3 max-w-[80%]">
                  <Skeleton className="h-4 w-56" />
                </div>
              </div>
            </div>

            <div className="mb-8 px-4">
              <div className="flex justify-start">
                <div className="w-full max-w-none space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[88%]" />
                  <Skeleton className="h-4 w-[92%]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Skeleton for input form */}
        <div className="w-full fixed bottom-0 left-0 right-0 flex justify-center bg-background">
          <div className="w-full max-w-2xl m-4">
            <Skeleton className="h-16 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    )
  }

  // Check if we should show skeleton for assistant response
  // Show skeleton when:
  // 1. isLoading is true (API call in progress)
  // 2. We have user messages but no corresponding assistant messages yet
  // 3. OR we have fewer assistant messages than user messages
  const assistantMessageCount = messages.filter((m) => m.role === "assistant").length
  const shouldShowAssistantSkeleton = isLoading && userMessageCount > assistantMessageCount

  // Get current model info for display
  const currentModelInfo = getModelInfo(selectedModel)

  return (
    <>
      <div className="flex flex-col w-full stretch h-[100dvh]">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto pb-36 pt-24">
          <div className="max-w-2xl mx-auto">
            {messages.map((message, index) => {
              console.log("🎨 Rendering message:", message)
              return (
                <div key={message.id} className="mb-8 px-4">
                {message.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="bg-secondary prose prose-gray dark:prose-invert rounded-2xl px-4 py-3 max-w-[80%] break-words">
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-start">
                    <div className="max-w-none w-full prose prose-gray dark:prose-invert">
                      {/* Model info header - use message-specific data or turn settings */}
                      <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
                        {(() => {
                          const messageSettings = getMessageSettings(message, index)
                          const messageModelInfo = getModelInfo(messageSettings.model)

                          return (
                            <>
                              {/* Provider Logo */}
                              {messageModelInfo?.providerLogo && (
                                <span className="flex items-center">{getProviderLogo(messageModelInfo.provider)}</span>
                              )}

                              {/* Model Logo */}
                              {messageModelInfo?.modelLogo && (
                                <span className="flex items-center">{getModelLogo(messageSettings.model)}</span>
                              )}

                              {/* Model Name */}
                              <span className="font-medium">{messageModelInfo?.label || messageSettings.model}</span>

                              {/* Web Search Label or Results Button */}
                              {messageSettings.webSearch && (
                                <>
                                  {((message as MessageWithModelInfo).citations && (message as MessageWithModelInfo).citations!.length > 0) ? (
                                    <Sheet>
                                      <SheetTrigger asChild>
                                        <button className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-full hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-1">
                                          <div className="flex -space-x-1">
                                            {(message as MessageWithModelInfo).citations!.slice(0, 3).map((citation, index) => {
                                              const domain = (() => {
                                                try {
                                                  return new URL(citation.url).hostname.replace('www.', '')
                                                } catch {
                                                  return citation.url
                                                }
                                              })()
                                              const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=16`
                                              return (
                                                <img
                                                  key={index}
                                                  src={faviconUrl}
                                                  alt={domain}
                                                  className="w-4 h-4 rounded-full border border-white dark:border-gray-800"
                                                  onError={(e) => {
                                                    const target = e.target as HTMLImageElement
                                                    target.style.display = 'none'
                                                  }}
                                                />
                                              )
                                            })}
                                          </div>
                                          <span>{(message as MessageWithModelInfo).citations!.length} web pages</span>
                                        </button>
                                      </SheetTrigger>
                                      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
                                        <SheetHeader className="flex-shrink-0 px-6 pt-6">
                                          <SheetTitle>Web Search Results</SheetTitle>
                                        </SheetHeader>
                                        <div className="flex-1 overflow-y-auto px-6">
                                          {(message as MessageWithModelInfo).citations!.map((citation, index) => {
                                            const domain = (() => {
                                              try {
                                                return new URL(citation.url).hostname.replace('www.', '')
                                              } catch {
                                                return citation.url
                                              }
                                            })()
                                            const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
                                            return (
                                              <div
                                                key={index}
                                                className="cursor-pointer px-4 py-3 hover:bg-accent hover:text-accent-foreground transition-colors border-b-0 border-border rounded-xl"
                                                onClick={() => window.open(citation.url, '_blank')}
                                              >
                                                <div className="font-medium text-sm line-clamp-2 mb-1">
                                                  {citation.title}
                                                </div>
                                                <div className="text-xs text-muted-foreground line-clamp-3 mb-2">
                                                  {citation.content}
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                  <img
                                                    src={faviconUrl}
                                                    alt={domain}
                                                    className="w-4 h-4 rounded-full"
                                                    onError={(e) => {
                                                      const target = e.target as HTMLImageElement
                                                      target.style.display = 'none'
                                                    }}
                                                  />
                                                  <span className="truncate">{domain}</span>
                                                </div>
                                              </div>
                                            )
                                          })}
                                          <div className="pb-6"></div>
                                        </div>
                                      </SheetContent>
                                    </Sheet>
                                  ) : (
                                    <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-full">
                                      Web Search
                                    </span>
                                  )}
                                </>
                              )}
                            </>
                          )
                        })()}
                      </div>

                      {/* Message Content */}
                      <div className="text-foreground leading-relaxed">
                        {renderMarkdown(message.content, (message as MessageWithModelInfo).citations)}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {/* Loading skeleton for assistant response - show when waiting for assistant response */}
          {shouldShowAssistantSkeleton && (
            <div className="flex justify-start mb-8 px-4">
              <div className="w-full max-w-none space-y-3">
                {/* Model info header skeleton - use streaming settings if available, otherwise current selection */}
                <div className="flex items-center gap-2 mb-3">
                  {(() => {
                    const streamingModel = currentStreamingSettings?.model || selectedModel
                    const streamingWebSearch = currentStreamingSettings?.webSearch ?? webSearchEnabled
                    const streamingModelInfo = getModelInfo(streamingModel)

                    return (
                      <>
                        {streamingModelInfo?.providerLogo && (
                          <span className="flex items-center">{getProviderLogo(streamingModelInfo.provider)}</span>
                        )}

                        {streamingModelInfo?.modelLogo && (
                          <span className="flex items-center">{getModelLogo(streamingModel)}</span>
                        )}

                        <span className="text-sm font-medium text-muted-foreground">
                          {streamingModelInfo?.label || streamingModel}
                        </span>

                        {streamingWebSearch && (
                          <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-full">
                            Web Search
                          </span>
                        )}
                      </>
                    )
                  })()}
                </div>

                {/* Content skeleton */}
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-[90%]" />
                <Skeleton className="h-4 w-[75%]" />
                <Skeleton className="h-4 w-[85%]" />
                <Skeleton className="h-4 w-[60%]" />
              </div>
            </div>
          )}

          {/* Error display */}
          {error && (
            <div className="flex justify-start mb-8 px-4">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 max-w-[80%]">
                <div className="text-red-700 dark:text-red-300">
                  <strong>Error:</strong> {error.message}
                </div>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
          </div>
        </div>

        {/* Fixed input form container */}
        <div className="w-full fixed bottom-0 left-0 right-0 flex justify-center z-50 bg-background">
          <div className="w-full max-w-2xl m-4">
            <SearchInput
              mode="chat"
              input={input}
              handleInputChange={handleInputChange}
              handleSubmit={handleChatSubmit}
              isLoading={isLoading}
              placeholder="Ask a follow-up question..."
            />
          </div>

          {/* Avatar component at the left side */}
          <div className="fixed bottom-0 left-0 flex justify-end z-50 my-2 mx-4 hidden md:flex">
            <UserAvatar />
          </div>

          {/* MoreVertical Ellipsis at the right side */}
          <div className="fixed bottom-0 right-0 flex justify-end z-50 my-2 mx-4 hidden md:flex">
            <DropdownMenu open={isEllipsisOpen} onOpenChange={setIsEllipsisOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Info className="mx-2 h-4 w-4" />
                  <span>About</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <FileText className="mx-2 h-4 w-4" />
                  <span>Terms</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <HelpCircle className="mx-2 h-4 w-4" />
                  <span>Help</span>
                </DropdownMenuItem>
                <div className="flex justify-between items-center text-sm">
                  <div className="flex flex-1 justify-between items-center">
                    <a href="mailto:mail@qery.ai">
                      <Button variant="ghost" size="icon" className="rounded-lg">
                        <Mail className="h-4 w-4"></Mail>
                      </Button>
                    </a>
                    <a href="https://x.com/QeryAIX" target="_blank" rel="noopener noreferrer">
                      <Button variant="ghost" size="icon" className="rounded-lg">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.80l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                      </Button>
                    </a>
                    <a href="https://github.com/QeryAI/qery.ai" target="_blank" rel="noopener noreferrer">
                      <Button variant="ghost" size="icon" className="rounded-lg">
                        <Github className="h-4 w-4"></Github>
                      </Button>
                    </a>
                  </div>
                </div>
                <DropdownMenuItem disabled>© 2025 QeryAI</DropdownMenuItem>
                <DropdownMenuItem disabled>Made with ❤️ in India</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <LoginModal open={loginModalOpen} onOpenChange={setLoginModalOpen} />
    </>
  )
}
