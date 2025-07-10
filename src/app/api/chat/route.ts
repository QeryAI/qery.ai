import { openai } from "@ai-sdk/openai"
import { xai } from "@ai-sdk/xai"
import { anthropic } from "@ai-sdk/anthropic"
import { mistral } from "@ai-sdk/mistral"
import { deepseek } from "@ai-sdk/deepseek"
import { streamText } from "ai"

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

async function searchTavily(query: string): Promise<string> {
  console.log("🔍 Starting Tavily search for query:", query)

  try {
    if (!process.env.TAVILY_API_KEY) {
      console.warn("⚠️ TAVILY_API_KEY not found, skipping web search")
      return ""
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
    return searchContext || ""
  } catch (error) {
    console.error("❌ Tavily search error:", error)
    return ""
  }
}

function getModelProvider(modelId: string) {
  console.log("🤖 Getting provider for model:", modelId)

  // xAI models
  if (modelId.startsWith("grok")) {
    return xai(modelId)
  }

  // OpenAI models
  if (modelId.startsWith("gpt") || modelId.includes("openai")) {
    return openai(modelId.replace("openai-", ""))
  }

  // Anthropic models
  if (modelId.startsWith("claude")) {
    return anthropic(modelId)
  }

  // Mistral models
  if (modelId.startsWith("mistral")) {
    return mistral(modelId)
  }

  // DeepSeek models
  if (modelId.startsWith("deepseek")) {
    return deepseek(modelId)
  }

  // Default to OpenAI
  console.log("⚠️ Unknown model, defaulting to OpenAI:", modelId)
  return openai("gpt-4o")
}

export async function POST(req: Request) {
  console.log("🚀 Chat API route called")

  try {
    const body = await req.json()
    console.log("📝 Request body:", JSON.stringify(body, null, 2))

    const { messages, webSearch = false, model = "gpt-4o" } = body

    if (!messages || !Array.isArray(messages)) {
      console.error("❌ Invalid messages format:", messages)
      return new Response(JSON.stringify({ error: "Invalid messages format" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    console.log("💬 Messages count:", messages.length)
    console.log("🌐 Web search enabled:", webSearch)
    console.log("🤖 Model:", model)

    let systemPrompt = "You are a helpful AI assistant. Provide accurate and helpful responses."
    const userMessage = messages[messages.length - 1]?.content || ""
    console.log("👤 User message:", userMessage)

    // If web search is enabled, search first and add context
    if (webSearch && userMessage) {
      console.log("🔍 Performing web search...")
      const searchResults = await searchTavily(userMessage)

      if (searchResults) {
        systemPrompt = `You are a helpful AI assistant. Use the following web search results to provide accurate and up-to-date information. Cite sources when relevant.

Web Search Results:
${searchResults}

Based on these search results, please provide a comprehensive answer to the user's question.`
        console.log("✅ Web search results added to system prompt")
      } else {
        console.log("⚠️ No web search results obtained")
      }
    }

    // Get the appropriate model provider
    const modelProvider = getModelProvider(model)
    console.log("🎯 Using model provider for:", model)

    // Prepare messages with system prompt
    const processedMessages = [{ role: "system", content: systemPrompt }, ...messages]
    console.log("📋 Processed messages count:", processedMessages.length)

    console.log("🎯 Calling AI provider with model:", model)

    const result = streamText({
      model: modelProvider,
      messages: processedMessages,
      temperature: 0.7,
      maxTokens: 2000,
    })

    console.log("✅ AI provider streamText call successful")

    const response = result.toDataStreamResponse()
    console.log("📤 Returning streaming response")

    return response
  } catch (error) {
    console.error("❌ Chat API error:", error)
    if (error instanceof Error) {
      console.error("📊 Error details:", {
        name: error.name,
        message: error.message,
        stack: error.stack,
      })
    } else {
      console.error("📊 Error details:", error)
    }

    return new Response(
      JSON.stringify({
        error: "Failed to process request",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    )
  }
}
