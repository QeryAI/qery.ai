"use client"
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useInitialQuery } from "@/context/InitialQueryContext"
import { useAuth } from "@/components/auth/auth-provider"
import { UserAvatar } from "@/components/auth/user-avatar"
import { useChat } from "@ai-sdk/react"
import { MoreVertical, Mail, Github, Info, HelpCircle, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { LoginModal } from "@/components/auth/login-modal"
import { SearchInput } from "@/components/search-input"
import { useParams } from "next/navigation"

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
  const [loginModalOpen, setLoginModalOpen] = useState(false)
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
                  You need to be logged in to access this chat.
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

        {/* Fixed input form container */}
        <div className="w-full fixed bottom-0 left-0 right-0 flex justify-center z-50 bg-background">
          <div className="w-full max-w-2xl m-4">
            <SearchInput
              mode="chat"
              input={input}
              handleInputChange={handleInputChange}
              handleSubmit={handleSubmit}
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
