interface TavilySearchResult {
  title: string
  url: string
  content: string
  score: number
}

interface TavilyResponse {
  results: TavilySearchResult[]
}

export async function searchTavily(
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
