import { createClientForRequest } from "@/lib/supabase/server"

// Helper function to ensure chat exists and user has access
export async function ensureChatExists(
  request: Request,
  chatId: string,
  userId: string,
  userMessage?: string,
): Promise<{ exists: boolean; error?: any }> {
  try {
    console.log("🔍 Checking if chat exists:", chatId, "for user:", userId)

    const supabase = createClientForRequest(request)

    // First, try to select the chat
    const { data: existingChat, error: selectError } = await supabase
      .from("chats")
      .select("id, user_id")
      .eq("id", chatId)
      .eq("user_id", userId)
      .single()

    if (selectError) {
      if (selectError.code === "PGRST116") {
        // Chat doesn't exist, let's create it
        console.log("📝 Chat doesn't exist, creating it...")

        // Generate a title from the user message or use default
        const title = userMessage ? userMessage.slice(0, 100) : "New Chat"

        // Use upsert to handle potential race conditions
        const { data: newChat, error: upsertError } = await supabase
          .from("chats")
          .upsert(
            {
              id: chatId,
              user_id: userId,
              title,
              starred: false,
              turn_count: 0,
              total_messages: 0,
            },
            {
              onConflict: "id",
              ignoreDuplicates: false,
            },
          )
          .select("id")
          .single()

        if (upsertError) {
          console.error("❌ Error upserting chat:", upsertError)

          // If it's still a duplicate key error, the chat might have been created by another request
          // Let's try to select it again
          if (upsertError.code === "23505") {
            console.log("🔄 Duplicate key error, trying to select existing chat...")
            const { data: retryChat, error: retryError } = await supabase
              .from("chats")
              .select("id, user_id")
              .eq("id", chatId)
              .eq("user_id", userId)
              .single()

            if (retryError) {
              console.error("❌ Error on retry select:", retryError)
              return { exists: false, error: retryError }
            }

            if (retryChat) {
              console.log("✅ Chat found on retry")
              return { exists: true }
            }
          }

          return { exists: false, error: upsertError }
        }

        console.log("✅ Chat created successfully:", newChat?.id || chatId)
        return { exists: true }
      } else {
        console.error("❌ Error selecting chat:", selectError)
        return { exists: false, error: selectError }
      }
    }

    if (existingChat) {
      console.log("✅ Chat exists and belongs to user")
      return { exists: true }
    }

    console.log("❌ Chat exists but doesn't belong to user")
    return { exists: false, error: new Error("Chat not accessible") }
  } catch (error) {
    console.error("❌ Exception in ensureChatExists:", error)
    return { exists: false, error }
  }
}

// Helper function to save message directly using server client
export async function saveMessageToDatabase(
  request: Request,
  params: {
    chatId: string
    userId: string
    role: "user" | "assistant"
    content: string
    turnNumber: number
    messageOrder: number
    modelProvider?: string
    modelName?: string
    webSearchUsed?: boolean
    processingTimeMs?: number
    generationTimeMs?: number
    tokenCount?: number
    citations?: Array<{
      url: string
      title: string
      content: string
      score?: number
    }>
  },
): Promise<{ messageId?: string; error?: any }> {
  try {
    console.log("💾 Starting saveMessageToDatabase with params:", {
      chatId: params.chatId,
      userId: params.userId,
      role: params.role,
      contentLength: params.content.length,
      turnNumber: params.turnNumber,
      messageOrder: params.messageOrder,
    })

    // First ensure the chat exists and user has access
    const { exists, error: chatError } = await ensureChatExists(
      request,
      params.chatId,
      params.userId,
      params.role === "user" ? params.content : undefined,
    )

    if (!exists || chatError) {
      console.error("❌ Chat doesn't exist or user doesn't have access:", chatError)
      return { error: chatError || new Error("Chat not accessible") }
    }

    const supabase = createClientForRequest(request)

    if (typeof supabase.from !== "function") {
      const error = new Error("Supabase server client is not properly initialized - from is not a function")
      console.error("❌", error.message)
      return { error }
    }

    const messageData: any = {
      chat_id: params.chatId,
      role: params.role,
      content: params.content,
      turn_number: params.turnNumber,
      message_order: params.messageOrder,
      created_at: new Date().toISOString(),
      // Store model and web search info for both user and assistant messages
      model_provider: params.modelProvider,
      model_name: params.modelName,
      web_search_used: params.webSearchUsed || false,
    }

    // Add user-specific fields
    if (params.role === "user") {
      messageData.user_query_length = params.content.length
    }

    // Add assistant-specific fields
    if (params.role === "assistant") {
      messageData.processing_time_ms = params.processingTimeMs
      messageData.generation_time_ms = params.generationTimeMs
      messageData.token_count = params.tokenCount
      messageData.citations = params.citations || []
    }

    console.log("💾 Attempting to save message with data:", {
      ...messageData,
      content: messageData.content.substring(0, 100) + "...",
    })

    const { data, error } = await supabase.from("messages").insert(messageData).select("id").single()

    console.log("🔍 Database operation completed:")
    console.log("🔍 Data:", data)
    console.log("🔍 Error:", error)

    if (error) {
      console.error("❌ Error saving message to database:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      })
      return { error }
    }

    if (!data || !data.id) {
      const noDataError = new Error("No data returned from database insert")
      console.error("❌", noDataError.message)
      return { error: noDataError }
    }

    console.log("✅ Message saved successfully with ID:", data.id)
    return { messageId: data.id }
  } catch (error: any) {
    console.error("❌ Exception in saveMessageToDatabase:", {
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
    })
    return { error }
  }
}
