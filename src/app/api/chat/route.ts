import { streamText } from "ai"
import { createClientForRequest } from "@/lib/supabase/server"
import { searchTavily } from "@/lib/chat/search"
import { getModelProvider } from "@/lib/chat/providers"
import { saveMessageToDatabase } from "@/lib/chat/persistence"

// Allow streaming responses up to 30 seconds
export const maxDuration = 30

export async function POST(req: Request) {
  console.log("🚀 Chat API route called")

  try {
    const body = await req.json()
    console.log("📝 Request body received:", {
      messagesCount: body.messages?.length,
      webSearch: body.webSearch,
      model: body.model,
      chatId: body.chatId,
    })

    const { messages, webSearch = false, model = "gpt-4o", chatId } = body

    if (!messages || !Array.isArray(messages)) {
      console.error("❌ Invalid messages format:", messages)
      return new Response(JSON.stringify({ error: "Invalid messages format" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    if (!chatId) {
      console.error("❌ No chatId provided")
      return new Response(JSON.stringify({ error: "Chat ID is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    // Get authenticated user using the request-aware client
    console.log("🔐 Checking authentication...")
    const supabase = createClientForRequest(req)

    // Add more detailed authentication logging
    const cookies = req.headers.get("cookie")
    console.log("🔍 Request authentication details:", {
      hasCookies: !!cookies,
      cookieCount: cookies ? cookies.split(";").length : 0,
      userAgent: req.headers.get("user-agent")?.substring(0, 50) + "...",
      origin: req.headers.get("origin"),
      referer: req.headers.get("referer"),
    })

    let authAttempts = 0
    let user = null
    let authError = null

    // Try authentication with retry logic
    while (authAttempts < 3 && !user) {
      authAttempts++
      console.log(`🔐 Authentication attempt ${authAttempts}/3`)

      const authResult = await supabase.auth.getUser()
      user = authResult.data?.user
      authError = authResult.error

      if (authError) {
        console.error(`❌ Authentication error (attempt ${authAttempts}):`, authError)
        if (authAttempts < 3) {
          // Wait a bit before retrying
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      } else if (user) {
        console.log(`✅ Authentication successful on attempt ${authAttempts}:`, user.email)
        break
      } else {
        console.log(`⚠️ No user found on attempt ${authAttempts}`)
      }
    }

    if (authError && authAttempts >= 3) {
      console.error("❌ Authentication failed after 3 attempts:", authError)
      return new Response(
        JSON.stringify({
          error: "Authentication failed",
          details: authError.message,
          attempts: authAttempts,
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      )
    }

    if (!user) {
      console.error("❌ No user found after authentication attempts")
      return new Response(
        JSON.stringify({
          error: "Authentication required",
          attempts: authAttempts,
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      )
    }

    console.log("✅ User authenticated:", user.email)

    const userMessage = messages[messages.length - 1]?.content || ""
    if (!userMessage.trim()) {
      console.error("❌ Empty user message")
      return new Response(JSON.stringify({ error: "Message content is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    console.log("👤 User message:", userMessage.substring(0, 100) + "...")
    console.log("⚙️ Using settings:", { model, webSearch })

    // Calculate turn number - simple approach
    const turnNumber = Math.ceil(messages.length / 2)
    console.log("🔢 Turn number:", turnNumber)

    let citations: Array<{ url: string; title: string; content: string; score: number }> = []
    const processingStartTime = Date.now()

    // Prepare system prompt
    let systemPrompt = "You are a helpful AI assistant. Provide accurate and helpful responses."

    // If web search is enabled, search first and add context
    if (webSearch && userMessage) {
      console.log("🔍 Performing web search...")
      const searchResults = await searchTavily(userMessage)
      citations = searchResults.citations

      if (searchResults.results) {
        systemPrompt = `You are a helpful AI assistant. Use the following web search results to provide accurate and up-to-date information. Cite sources when relevant.

Web Search Results:
${searchResults.results}

Based on these search results, please provide a comprehensive answer to the user's question.`
        console.log("✅ Web search results added to system prompt")
      } else {
        console.log("⚠️ No web search results obtained")
      }
    }

    // Get the appropriate model provider
    const { provider: modelProvider, providerName } = getModelProvider(model)
    console.log("🎯 Using model provider:", providerName, "for model:", model)

    // Save user message to database with model and web search info
    console.log("💾 Saving user message to database...")
    const { messageId: userMessageId, error: userSaveError } = await saveMessageToDatabase(req, {
      chatId,
      userId: user.id,
      role: "user",
      content: userMessage,
      turnNumber,
      messageOrder: 1,
      modelProvider: providerName,
      modelName: model,
      webSearchUsed: webSearch,
    })

    if (userSaveError) {
      console.error("❌ Error saving user message:", userSaveError)
      return new Response(JSON.stringify({ error: "Failed to save user message", details: userSaveError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    }

    console.log("✅ User message saved with ID:", userMessageId)

    // Prepare messages with system prompt
    const processedMessages = [{ role: "system", content: systemPrompt }, ...messages]
    console.log("📋 Processed messages count:", processedMessages.length)

    console.log("🎯 Calling AI provider with model:", model)
    const generationStartTime = Date.now()

    const result = streamText({
      model: modelProvider,
      messages: processedMessages,
      temperature: 0.7,
      maxTokens: 2000,
      onFinish: async (finishResult) => {
        try {
          const generationEndTime = Date.now()
          const processingTime = generationEndTime - processingStartTime
          const generationTime = generationEndTime - generationStartTime

          console.log("✅ AI generation finished")
          console.log("⏱️ Processing time:", processingTime, "ms")
          console.log("⏱️ Generation time:", generationTime, "ms")
          console.log("📊 Token count:", finishResult.usage?.totalTokens)
          console.log("📝 Response length:", finishResult.text?.length)

          // Log assistant message completion with settings
          console.log("🤖 Assistant message completed with settings:", {
            model: model,
            modelProvider: providerName,
            webSearch: webSearch,
            processingTime: processingTime + "ms",
            generationTime: generationTime + "ms",
            tokenCount: finishResult.usage?.totalTokens,
            responseLength: finishResult.text?.length,
          })

          if (!finishResult.text) {
            console.error("❌ No text in finish result")
            return
          }

          // Save assistant message to database
          console.log("💾 Saving assistant message to database...")
          const { messageId: assistantMessageId, error: assistantSaveError } = await saveMessageToDatabase(req, {
            chatId,
            userId: user.id,
            role: "assistant",
            content: finishResult.text,
            turnNumber,
            messageOrder: 2,
            modelProvider: providerName,
            modelName: model,
            webSearchUsed: webSearch,
            processingTimeMs: processingTime,
            generationTimeMs: generationTime,
            tokenCount: finishResult.usage?.totalTokens,
            citations: citations.length > 0 ? citations : undefined,
          })

          if (assistantSaveError) {
            console.error("❌ Error saving assistant message:", assistantSaveError)
          } else {
            console.log("✅ Assistant message saved with ID:", assistantMessageId)
          }
        } catch (error) {
          console.error("❌ Error in onFinish callback:", error)
        }
      },
    })

    console.log("✅ AI provider streamText call successful")

    const response = result.toDataStreamResponse()
    console.log("📤 Returning streaming response")

    return response
  } catch (error: any) {
    console.error("❌ Chat API error:", error)
    console.error("📊 Error details:", {
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
    })

    return new Response(
      JSON.stringify({
        error: "Failed to process request",
        details: error?.message || "Unknown error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    )
  }
}
