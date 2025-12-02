import { openai } from "@ai-sdk/openai"
import { xai } from "@ai-sdk/xai"
import { anthropic } from "@ai-sdk/anthropic"
import { mistral } from "@ai-sdk/mistral"
import { deepseek } from "@ai-sdk/deepseek"
import { streamText } from "ai"
import { createClientForRequest } from "@/lib/supabase/server"

// Allow streaming responses up to 30 seconds
export const maxDuration = 30

interface TavilySearchResult {
  title: string
  url: string
  content: string
  score: number
}

interface TavilyResponse {
  results: TavilySearchResult[]
}

async function searchTavily(
  query: string,
): Promise<{ results: string; citations: Array<{ url: string; title: string; content: string; score: number }> }> {
  console.log("🔍 Starting Tavily search for query:", query)

  try {
    if (!process.env.TAVILY_API_KEY) {
      console.warn("⚠️ TAVILY_API_KEY not found, skipping web search")
      return { results: "", citations: [] }
    }

    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.TAVILY_API_KEY}`,
      },
      body: JSON.stringify({
        query,
        search_depth: "basic",
        include_answer: false,
        include_images: false,
        include_raw_content: false,
        max_results: 5,
      }),
    })

    console.log("📡 Tavily API response status:", response.status)

    if (!response.ok) {
      throw new Error(`Tavily API error: ${response.status}`)
    }

    const data: TavilyResponse = await response.json()
    console.log("📊 Tavily search results count:", data.results?.length || 0)

    // Format search results for context
    const searchContext = data.results
      ?.map(
        (result, index) => `[${index + 1}] ${result.title}
URL: ${result.url}
Content: ${result.content}
`,
      )
      .join("\n---\n")

    console.log("✅ Tavily search completed successfully")
    return {
      results: searchContext || "",
      citations: data.results || [],
    }
  } catch (error) {
    console.error("❌ Tavily search error:", error)
    return { results: "", citations: [] }
  }
}

function getModelProvider(modelId: string) {
  console.log("🤖 Getting provider for model:", modelId)

  try {
    // Check environment variables and provide helpful error messages
    const checkEnvVar = (varName: string, providerName: string) => {
      if (!process.env[varName]) {
        console.error(`❌ Missing environment variable: ${varName} for ${providerName}`)
        throw new Error(`${providerName} API key not configured. Please set ${varName} environment variable.`)
      }
    }

    // xAI models (Grok)
    if (modelId.startsWith("grok")) {
      checkEnvVar("XAI_API_KEY", "xAI")
      return { provider: xai(modelId), providerName: "xAI" }
    }

    // OpenAI models
    if (modelId.startsWith("gpt") || modelId.includes("openai")) {
      checkEnvVar("OPENAI_API_KEY", "OpenAI")
      return { provider: openai(modelId.replace("openai-", "")), providerName: "OpenAI" }
    }

    // Anthropic models (Claude)
    if (modelId.startsWith("claude")) {
      checkEnvVar("ANTHROPIC_API_KEY", "Anthropic")
      return { provider: anthropic(modelId), providerName: "Anthropic" }
    }

    // Mistral models
    if (modelId.startsWith("mistral")) {
      checkEnvVar("MISTRAL_API_KEY", "Mistral")
      return { provider: mistral(modelId), providerName: "Mistral" }
    }

    // DeepSeek models
    if (modelId.startsWith("deepseek")) {
      checkEnvVar("DEEPSEEK_API_KEY", "DeepSeek")
      return { provider: deepseek(modelId), providerName: "DeepSeek" }
    }

    // Default to OpenAI if available
    console.log("⚠️ Unknown model, attempting to use OpenAI:", modelId)
    checkEnvVar("OPENAI_API_KEY", "OpenAI")
    return { provider: openai("gpt-4o"), providerName: "OpenAI" }
  } catch (error) {
    console.error("❌ Error getting model provider:", error)
    throw error
  }
}

// Cost calculation function based on provider and model
function calculateCosts(
  providerName: string,
  modelName: string,
  inputTokens: number,
  outputTokens: number
): { inputCost: number; outputCost: number; totalCost: number } {
  // Convert tokens to millions for pricing
  const inputTokensInMillions = inputTokens / 1_000_000
  const outputTokensInMillions = outputTokens / 1_000_000

  let inputCostPerMillion = 0
  let outputCostPerMillion = 0

  switch (providerName) {
    case "OpenAI":
      if (modelName.includes("gpt-4o")) {
        inputCostPerMillion = 2.50
        outputCostPerMillion = 10.00
      } else if (modelName.includes("gpt-4o-mini")) {
        inputCostPerMillion = 0.15
        outputCostPerMillion = 0.60
      } else if (modelName.includes("gpt-4")) {
        inputCostPerMillion = 30.00
        outputCostPerMillion = 60.00
      } else if (modelName.includes("gpt-3.5")) {
        inputCostPerMillion = 0.50
        outputCostPerMillion = 1.50
      } else {
        // Default GPT-4o pricing
        inputCostPerMillion = 2.50
        outputCostPerMillion = 10.00
      }
      break

    case "Anthropic":
      if (modelName.includes("claude-3-5-sonnet")) {
        inputCostPerMillion = 3.00
        outputCostPerMillion = 15.00
      } else if (modelName.includes("claude-3-haiku")) {
        inputCostPerMillion = 0.25
        outputCostPerMillion = 1.25
      } else if (modelName.includes("claude-3-sonnet")) {
        inputCostPerMillion = 3.00
        outputCostPerMillion = 15.00
      } else {
        // Default Claude pricing
        inputCostPerMillion = 3.00
        outputCostPerMillion = 15.00
      }
      break

    case "xAI":
      // Grok pricing (similar to GPT-4 level)
      inputCostPerMillion = 2.50
      outputCostPerMillion = 10.00
      break

    case "Mistral":
      if (modelName.includes("large")) {
        inputCostPerMillion = 2.00
        outputCostPerMillion = 6.00
      } else {
        inputCostPerMillion = 0.25
        outputCostPerMillion = 0.25
      }
      break

    case "DeepSeek":
      inputCostPerMillion = 0.14
      outputCostPerMillion = 0.28
      break

    default:
      // Default pricing
      inputCostPerMillion = 1.00
      outputCostPerMillion = 2.00
      break
  }

  const inputCost = inputTokensInMillions * inputCostPerMillion
  const outputCost = outputTokensInMillions * outputCostPerMillion
  const totalCost = inputCost + outputCost

  return {
    inputCost: Math.round(inputCost * 1_000_000) / 1_000_000, // Round to 6 decimal places
    outputCost: Math.round(outputCost * 1_000_000) / 1_000_000,
    totalCost: Math.round(totalCost * 1_000_000) / 1_000_000,
  }
}

// Helper function to ensure chat exists and user has access
async function ensureChatExists(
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
async function saveMessageToDatabase(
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
    inputTokens?: number
    outputTokens?: number
    inputCost?: number
    outputCost?: number
    totalCost?: number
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
      messageData.input_tokens = params.inputTokens
      messageData.output_tokens = params.outputTokens
      messageData.input_cost = params.inputCost
      messageData.output_cost = params.outputCost
      messageData.total_cost = params.totalCost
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
          console.log("📊 Token usage:", {
            promptTokens: finishResult.usage?.promptTokens,
            completionTokens: finishResult.usage?.completionTokens,
            totalTokens: finishResult.usage?.totalTokens,
          })
          console.log("📝 Response length:", finishResult.text?.length)

          if (!finishResult.text) {
            console.error("❌ No text in finish result")
            return
          }

          // Calculate costs
          const inputTokens = finishResult.usage?.promptTokens || 0
          const outputTokens = finishResult.usage?.completionTokens || 0
          const { inputCost, outputCost, totalCost } = calculateCosts(
            providerName,
            model,
            inputTokens,
            outputTokens
          )

          console.log("💰 Cost calculation:", {
            inputTokens,
            outputTokens,
            inputCost,
            outputCost,
            totalCost,
          })

          // Log assistant message completion with settings
          console.log("🤖 Assistant message completed with settings:", {
            model: model,
            modelProvider: providerName,
            webSearch: webSearch,
            processingTime: processingTime + "ms",
            generationTime: generationTime + "ms",
            tokenCount: finishResult.usage?.totalTokens,
            inputTokens,
            outputTokens,
            totalCost,
            responseLength: finishResult.text?.length,
          })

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
            inputTokens,
            outputTokens,
            inputCost,
            outputCost,
            totalCost,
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
