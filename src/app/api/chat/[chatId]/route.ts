import { createClientForRequest } from "@/lib/supabase/server"

export async function GET(request: Request, { params }: { params: Promise<{ chatId: string }> }) {
  try {
    // Await params before accessing properties
    const { chatId } = await params
    console.log("🔍 Loading chat messages for:", chatId)

    const supabase = createClientForRequest(request)

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      console.error("❌ Authentication error:", authError)
      return Response.json({ error: "Authentication required" }, { status: 401 })
    }

    // Verify chat belongs to user and get chat info
    const { data: chat, error: chatError } = await supabase
      .from("chats")
      .select("id, title, user_id")
      .eq("id", chatId)
      .eq("user_id", user.id)
      .single()

    if (chatError) {
      if (chatError.code === "PGRST116") {
        // Chat doesn't exist yet - this is normal for new chats
        console.log("📝 Chat doesn't exist yet, returning empty state")
        return Response.json({
          chat: { id: chatId, title: "New Chat" },
          messages: [],
        })
      }
      console.error("❌ Chat error:", chatError)
      return Response.json({ error: "Chat not found" }, { status: 404 })
    }

    if (!chat) {
      console.log("📝 Chat not found, returning empty state")
      return Response.json({
        chat: { id: chatId, title: "New Chat" },
        messages: [],
      })
    }

    // Get messages for the chat
    const { data: messages, error: messagesError } = await supabase
      .from("messages")
      .select("*, model_name, model_provider, web_search_used, citations")
      .eq("chat_id", chatId)
      .order("turn_number", { ascending: true })
      .order("message_order", { ascending: true })

    if (messagesError) {
      console.error("❌ Error loading messages:", messagesError)
      return Response.json({ error: "Failed to load messages" }, { status: 500 })
    }

    console.log("✅ Loaded", messages?.length || 0, "messages for chat:", chat.title)

    // Define the type for a message row
    interface MessageRow {
      id: string
      role: string
      content: string
      created_at: string
      model_name?: string
      model_provider?: string
      web_search_used?: boolean
      [key: string]: any
    }

    // Convert database messages to the format expected by useChat
    const formattedMessages =
      messages?.map((msg: MessageRow) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        createdAt: new Date(msg.created_at),
        // Include model information for proper display
        model_name: msg.model_name,
        model_provider: msg.model_provider,
        web_search_used: msg.web_search_used,
        citations: msg.citations,
      })) || []

    return Response.json({
      chat: {
        id: chat.id,
        title: chat.title,
      },
      messages: formattedMessages,
    })
  } catch (error) {
    console.error("❌ Error in GET /api/chat/[chatId]:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}
