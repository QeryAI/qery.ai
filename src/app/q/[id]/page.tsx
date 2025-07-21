"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useInitialQuery } from "@/context/InitialQueryContext"
import { useAuth } from "@/components/auth/auth-provider"
import { UserAvatar } from "@/components/auth/user-avatar"
import { useChat } from "@ai-sdk/react"
import TextareaAutosize from "react-textarea-autosize"
import {
  SendHorizonal,
  Globe,
  Paperclip,
  ChevronsUpDown,
  MoreVertical,
  Mail,
  Github,
  Info,
  HelpCircle,
  FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { LoginModal } from "@/components/auth/login-modal"
import { useParams } from "next/navigation"

const models = [
  // xAI Models
  { label: "Grok 3", value: "grok-3", provider: "xAI" },
  { label: "Grok 2", value: "grok-2", provider: "xAI" },

  // OpenAI Models
  { label: "GPT-4o", value: "gpt-4o", provider: "OpenAI" },
  { label: "GPT-4o Mini", value: "gpt-4o-mini", provider: "OpenAI" },
  { label: "GPT-4 Turbo", value: "gpt-4-turbo", provider: "OpenAI" },
  { label: "GPT-3.5 Turbo", value: "gpt-3.5-turbo", provider: "OpenAI" },

  // Anthropic Models
  { label: "Claude 3.5 Sonnet", value: "claude-3-5-sonnet-20241022", provider: "Anthropic" },
  { label: "Claude 3.5 Haiku", value: "claude-3-5-haiku-20241022", provider: "Anthropic" },
  { label: "Claude 3 Opus", value: "claude-3-opus-20240229", provider: "Anthropic" },

  // Mistral Models
  { label: "Mistral Large", value: "mistral-large-latest", provider: "Mistral" },
  { label: "Mistral Small", value: "mistral-small-latest", provider: "Mistral" },

  // DeepSeek Models
  { label: "DeepSeek Chat", value: "deepseek-chat", provider: "DeepSeek" },
  { label: "DeepSeek Coder", value: "deepseek-coder", provider: "DeepSeek" },
]

// Simple markdown renderer for basic formatting
const renderMarkdown = (text: string) => {
  // Handle bold text **text**
  const boldRegex = /\*\*(.*?)\*\*/g
  const parts = text.split(boldRegex)

  return parts.map((part, index) => {
    if (index % 2 === 1) {
      // This is bold text
      return <strong key={index}>{part}</strong>
    }
    // Handle line breaks
    return part.split("\n").map((line, lineIndex, array) => (
      <span key={`${index}-${lineIndex}`}>
        {line}
        {lineIndex < array.length - 1 && <br />}
      </span>
    ))
  })
}

export default function Chat() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { initialQuery, setInitialQuery } = useInitialQuery()
  const [isTextareaFocused, setIsTextareaFocused] = useState(false)
  const [isGlobeEnabled, setIsGlobeEnabled] = useState(false)
  const [selectedModel, setSelectedModel] = useState(models[2].value) // Default to GPT-4o
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const chatBottomRef = useRef<HTMLDivElement>(null)
  const [isEllipsisOpen, setIsEllipsisOpen] = useState(false)
  const [chatData, setChatData] = useState<{ id: string; title: string } | null>(null)
  const [loadingChat, setLoadingChat] = useState(true)
  const [initialMessageSent, setInitialMessageSent] = useState(false)
  const [lastUserMessageCount, setLastUserMessageCount] = useState(0)
  const params = useParams()

  console.log("🎯 Chat component rendered")
  console.log("📝 Initial query:", initialQuery)
  console.log("👤 User:", user?.email || "Not logged in")
  console.log("🆔 Chat ID:", params.id)

  const { messages, input, handleInputChange, handleSubmit, isLoading, append, error, setMessages } = useChat({
    api: "/api/chat",
    body: {
      webSearch: isGlobeEnabled,
      model: selectedModel,
      chatId: params.id, // Pass the chat ID to the API
    },
    onFinish: (message) => {
      console.log("✅ Chat finished with message:", message)
      // Scroll to bottom when response is complete
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" })
    },
    onError: (error) => {
      console.error("❌ Chat error:", error)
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
      if (!user || !params.id) {
        setLoadingChat(false)
        return
      }

      try {
        console.log("🔄 Loading chat data for:", params.id)
        const response = await fetch(`/api/chat/${params.id}`, {
          credentials: "include",
        })

        if (!response.ok) {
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
        }
      } catch (error) {
        console.error("❌ Error loading chat data:", error)
      } finally {
        setLoadingChat(false)
      }
    }

    loadChatData()
  }, [user, params.id, setMessages])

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

      // Use append to add the message and trigger the API call
      const messageContent = initialQuery.trim()
      console.log("📤 Using append to send message:", messageContent)

      // Clear the initial query to prevent re-sending
      setInitialQuery("")

      // The append function from useChat automatically handles the API call
      append({
        role: "user",
        content: messageContent,
      })
    }
  }, [initialQuery, messages.length, append, user, loadingChat, initialMessageSent, isLoading, setInitialQuery])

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

  const handleFileUpload = () => {
    if (!user) {
      setLoginModalOpen(true)
      return
    }
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      console.log("📁 Files selected:", files)
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log("📝 Form submitted with input:", input)

    if (!user) {
      console.log("❌ User not authenticated, showing login modal")
      setLoginModalOpen(true)
      return
    }

    if (!input.trim() || isLoading) {
      console.log("⚠️ Form submission blocked - empty input or loading")
      return
    }

    console.log("📤 Submitting form with data:", { webSearch: isGlobeEnabled, model: selectedModel })

    handleSubmit(e, {
      data: {
        webSearch: isGlobeEnabled,
        model: selectedModel,
        ...(typeof params.id === "string" && { chatId: params.id }),
      },
    })
  }

  // Group models by provider for better organization
  const groupedModels = models.reduce(
    (acc, model) => {
      if (!acc[model.provider]) {
        acc[model.provider] = []
      }
      acc[model.provider].push(model)
      return acc
    },
    {} as Record<string, typeof models>,
  )

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="flex flex-col w-full max-w-2xl mx-auto stretch h-[100dvh]">
        <div className="flex-1 overflow-y-auto pb-36 pt-24 px-4">
          <div className="flex justify-center items-center h-full">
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
          <div className="flex-1 overflow-y-auto pb-36 pt-24 px-4">
            <div className="flex justify-center items-center h-full">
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
      <div className="flex flex-col w-full max-w-2xl mx-auto stretch h-[100dvh]">
        <div className="flex-1 overflow-y-auto pb-36 pt-24 px-4 space-y-8">
          {/* Skeleton for multiple user and assistant messages */}
          <div className="flex justify-end">
            <div className="bg-secondary rounded-2xl px-4 py-3 max-w-[80%]">
              <Skeleton className="h-4 w-48" />
            </div>
          </div>

          <div className="flex justify-start">
            <div className="w-full max-w-none space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[90%]" />
              <Skeleton className="h-4 w-[75%]" />
              <Skeleton className="h-4 w-[85%]" />
            </div>
          </div>

          <div className="flex justify-end">
            <div className="bg-secondary rounded-2xl px-4 py-3 max-w-[80%]">
              <Skeleton className="h-4 w-64" />
            </div>
          </div>

          <div className="flex justify-start">
            <div className="w-full max-w-none space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[95%]" />
              <Skeleton className="h-4 w-[80%]" />
              <Skeleton className="h-4 w-[70%]" />
              <Skeleton className="h-4 w-[60%]" />
            </div>
          </div>

          <div className="flex justify-end">
            <div className="bg-secondary rounded-2xl px-4 py-3 max-w-[80%]">
              <Skeleton className="h-4 w-56" />
            </div>
          </div>

          <div className="flex justify-start">
            <div className="w-full max-w-none space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[88%]" />
              <Skeleton className="h-4 w-[92%]" />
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

  return (
    <>
      <div className="flex flex-col w-full max-w-2xl mx-auto stretch h-[100dvh]">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto pb-36 pt-24 px-4">
          {messages.map((message) => {
            console.log("🎨 Rendering message:", message)
            return (
              <div key={message.id} className="mb-8">
                {message.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="bg-secondary prose prose-gray dark:prose-invert rounded-2xl px-4 py-3 max-w-[80%] break-words">
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-start">
                    <div className="max-w-none w-full prose prose-gray dark:prose-invert">
                      <div className="text-foreground leading-relaxed">{renderMarkdown(message.content)}</div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {/* Loading skeleton for assistant response - show when waiting for assistant response */}
          {shouldShowAssistantSkeleton && (
            <div className="flex justify-start mb-8">
              <div className="w-full max-w-none space-y-3">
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
            <div className="flex justify-start mb-8">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 max-w-[80%]">
                <div className="text-red-700 dark:text-red-300">
                  <strong>Error:</strong> {error.message}
                </div>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Avatar, Input and MoreVertical Ellipsis container */}
        <div className="w-full fixed bottom-0 left-0 right-0 flex justify-center z-50 bg-background">

          {/* Fixed input form - Higher z-index than footer */}
          <form
            onSubmit={onSubmit}
            className="w-full fixed bottom-0 left-0 right-0 flex justify-center bg-background z-50"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div
              className={`w-full max-w-2xl flex flex-col rounded-3xl bg-secondary/40 dark:bg-secondary/30 p-2 gap-1 border transition-all duration-200 m-4 ${
                isTextareaFocused ? "border-[hsl(var(--border-focus))]" : "border-neutral-200 dark:border-neutral-800"
              }`}
            >
              <TextareaAutosize
                placeholder="Ask a follow-up question..."
                className="w-full p-2 rounded resize-none bg-transparent text-base text-foreground placeholder:text-muted-foreground border-none focus:outline-none relative"
                style={{ width: "100%" }}
                value={input}
                onChange={handleInputChange}
                minRows={1}
                maxRows={10}
                onFocus={() => setIsTextareaFocused(true)}
                onBlur={() => setIsTextareaFocused(false)}
                disabled={isLoading}
              />

              {/* Control Bar */}
              <div className="flex flex-row items-center gap-1 justify-between flex-wrap pt-2">
                <div className="flex items-center gap-1 px-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="text-sm font-normal border-none flex items-center rounded-xl pl-2 pr-1 h-8"
                      >
                        {models.find((m) => m.value === selectedModel)?.label}
                        <ChevronsUpDown className="ml-1 h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="min-w-[200px] max-h-[300px] overflow-y-auto">
                      {Object.entries(groupedModels).map(([provider, providerModels]) => (
                        <div key={provider}>
                          <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{provider}</div>
                          {providerModels.map((model) => (
                            <DropdownMenuItem
                              key={model.value}
                              onClick={() => setSelectedModel(model.value)}
                              className="pl-4"
                            >
                              {model.label}
                            </DropdownMenuItem>
                          ))}
                        </div>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={() => setIsGlobeEnabled(!isGlobeEnabled)}
                          className={`rounded-xl h-8 w-8 transition-colors
                            ${
                              isGlobeEnabled
                                ? "bg-blue-100 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400"
                                : "text-muted-foreground hover:text-blue-500 dark:hover:text-blue-400"
                            }
                          `}
                        >
                          <Globe className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent
                        side="bottom"
                        className="px-3 py-2 text-xs bg-zinc-800/80 dark:bg-zinc-700/80 text-zinc-200 rounded-lg shadow-lg border-none"
                      >
                        {isGlobeEnabled ? "Disable Web Search" : "Enable Web Search"}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                <div className="flex items-center gap-1">
                  <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    onClick={handleFileUpload}
                    className="rounded-xl h-8 w-8"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="rounded-2xl bg-zinc-300 hover:bg-zinc-200 dark:bg-zinc-600 dark:hover:bg-zinc-500"
                  >
                    <SendHorizonal className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>
          </form>
          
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
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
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
