"use client"
import type React from "react"
import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, MessagesSquare, Calendar, Star, Trash2, MoreVertical, ExternalLink } from "lucide-react"
import { useAuth } from "@/components/auth/auth-provider"
import { createClient } from "@/lib/supabase/client"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface ChatMetadata {
  id: string
  title: string
  last_message_at: string
  turn_count: number
  total_messages: number
  starred: boolean
  created_at: string
}

interface ChatHistoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChatHistoryModal({ open, onOpenChange }: ChatHistoryModalProps) {
  const { user } = useAuth()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [chats, setChats] = useState<ChatMetadata[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load chats when modal opens
  useEffect(() => {
    if (open && user) {
      loadChats()
    }
  }, [open, user])

  const loadChats = async () => {
    if (!user) return

    setLoading(true)
    setError(null)

    try {
      console.log("📚 Loading user chats...")
      const supabase = createClient()

      const { data: userChats, error: chatsError } = await supabase
        .from("chats")
        .select(`
          id,
          title,
          last_message_at,
          turn_count,
          total_messages,
          starred,
          created_at
        `)
        .eq("user_id", user.id)
        .order("last_message_at", { ascending: false })
        .limit(100)

      if (chatsError) {
        console.error("❌ Error loading chats:", chatsError)
        setError("Failed to load chat history")
        return
      }

      console.log("✅ Loaded", userChats?.length || 0, "chats")
      setChats(userChats || [])
    } catch (error) {
      console.error("❌ Exception loading chats:", error)
      setError("Failed to load chat history")
    } finally {
      setLoading(false)
    }
  }

  // Filter chats based on search query
  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats

    const query = searchQuery.toLowerCase()
    return chats.filter((chat) => chat.title.toLowerCase().includes(query))
  }, [chats, searchQuery])

  // Group chats by date for better organization
  const groupedChats = useMemo(() => {
    const groups: { [key: string]: ChatMetadata[] } = {}

    filteredChats.forEach((chat) => {
      const date = new Date(chat.last_message_at)
      const now = new Date()
      const diffTime = now.getTime() - date.getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

      let groupKey: string
      if (diffDays === 0) {
        groupKey = "Today"
      } else if (diffDays === 1) {
        groupKey = "Yesterday"
      } else if (diffDays < 7) {
        groupKey = "This Week"
      } else if (diffDays < 30) {
        groupKey = "This Month"
      } else {
        groupKey = "Older"
      }

      if (!groups[groupKey]) {
        groups[groupKey] = []
      }
      groups[groupKey].push(chat)
    })

    // Sort groups by priority
    const sortedGroups: { [key: string]: ChatMetadata[] } = {}
    const groupOrder = ["Today", "Yesterday", "This Week", "This Month", "Older"]

    groupOrder.forEach((key) => {
      if (groups[key]) {
        sortedGroups[key] = groups[key].sort(
          (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
        )
      }
    })

    return sortedGroups
  }, [filteredChats])

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    } else if (diffDays === 1) {
      return "Yesterday"
    } else if (diffDays < 7) {
      return `${diffDays} days ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  const handleChatClick = (chatId: string) => {
    router.push(`/q/${chatId}`)
    onOpenChange(false)
  }

  const handleToggleStarred = async (chatId: string, event: React.MouseEvent) => {
    event.stopPropagation()

    try {
      const supabase = createClient()
      const chat = chats.find((c) => c.id === chatId)
      if (!chat) return

      const { error } = await supabase.from("chats").update({ starred: !chat.starred }).eq("id", chatId)

      if (error) {
        console.error("❌ Error toggling starred:", error)
        return
      }

      // Update local state
      setChats((prevChats) =>
        prevChats.map((chat) => (chat.id === chatId ? { ...chat, starred: !chat.starred } : chat)),
      )
    } catch (error) {
      console.error("❌ Exception toggling starred:", error)
    }
  }

  const handleDeleteChat = async (chatId: string, event: React.MouseEvent) => {
    event.stopPropagation()

    if (!confirm("Are you sure you want to delete this chat? This action cannot be undone.")) {
      return
    }

    try {
      const supabase = createClient()

      // Delete messages first (due to foreign key constraint)
      const { error: messagesError } = await supabase.from("messages").delete().eq("chat_id", chatId)

      if (messagesError) {
        console.error("❌ Error deleting messages:", messagesError)
        return
      }

      // Then delete the chat
      const { error: chatError } = await supabase.from("chats").delete().eq("id", chatId)

      if (chatError) {
        console.error("❌ Error deleting chat:", chatError)
        return
      }

      // Remove from local state
      setChats((prevChats) => prevChats.filter((chat) => chat.id !== chatId))
    } catch (error) {
      console.error("❌ Exception deleting chat:", error)
    }
  }

  const handleClose = () => {
    setSearchQuery("")
    onOpenChange(false)
  }

  const starredChats = chats.filter((chat) => chat.starred)

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessagesSquare className="h-5 w-5" />
            Chat History
          </DialogTitle>
        </DialogHeader>

        {/* Search Field */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 rounded-lg"
          />
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-3 p-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="text-red-500 text-4xl mb-4">❌</div>
              <h3 className="font-medium mb-2">Failed to load chat history</h3>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button variant="outline" onClick={loadChats} className="bg-transparent">
                Try Again
              </Button>
            </div>
          ) : Object.keys(groupedChats).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <MessagesSquare className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2 text-lg">{searchQuery ? "No chats found" : "No chat history yet"}</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                {searchQuery
                  ? "Try adjusting your search terms or browse all chats"
                  : "Start a conversation to see your chat history here. All your conversations will be saved and searchable."}
              </p>
              {searchQuery && (
                <Button variant="outline" onClick={() => setSearchQuery("")} className="mt-4 bg-transparent">
                  Clear Search
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedChats).map(([groupName, groupChats]) => (
                <div key={groupName}>
                  <h4 className="text-sm font-medium text-muted-foreground mb-3 px-2">
                    {groupName} ({groupChats.length})
                  </h4>
                  <div className="space-y-1">
                    {groupChats.map((chat) => (
                      <div
                        key={chat.id}
                        onClick={() => handleChatClick(chat.id)}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 cursor-pointer group transition-colors"
                      >
                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                          <div className="flex-shrink-0">
                            <MessagesSquare className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-sm truncate">{chat.title}</h4>
                              {chat.starred && <Star className="h-3 w-3 text-yellow-500 fill-current flex-shrink-0" />}
                            </div>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(chat.last_message_at)}
                              </span>
                              {/* <span>{chat.turn_count} turns</span> */}
                              {/* <span>{chat.total_messages} messages</span> */}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => handleToggleStarred(chat.id, e)}
                            className="h-8 w-8"
                            title={chat.starred ? "Remove from favorites" : "Add to favorites"}
                          >
                            <Star
                              className={`h-4 w-4 ${chat.starred ? "text-yellow-500 fill-current" : "text-muted-foreground"}`}
                            />
                          </Button>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => e.stopPropagation()}
                                className="h-8 w-8"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleChatClick(chat.id)
                                }}
                              >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Open chat
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={(e) => handleToggleStarred(chat.id, e)}>
                                <Star className="mr-2 h-4 w-4" />
                                {chat.starred ? "Remove from favorites" : "Add to favorites"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => handleDeleteChat(chat.id, e)}
                                className="text-red-600 dark:text-red-400"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete chat
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer with stats and actions */}
        {!loading && !error && chats.length > 0 && (
          <div className="border-t pt-4 flex items-center justify-between text-xs text-muted-foreground">
            <div>
              {searchQuery
                ? `${Object.values(groupedChats).flat().length} of ${chats.length} chats`
                : `${chats.length} total chats`}
              {starredChats.length > 0 && ` • ${starredChats.length} starred`}
            </div>
            <div className="flex items-center gap-2">
              {searchQuery && (
                <Button variant="ghost" size="sm" onClick={() => setSearchQuery("")} className="h-7 px-2 text-xs">
                  Clear search
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={loadChats} className="h-7 px-2 text-xs">
                Refresh
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
