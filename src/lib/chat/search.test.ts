import { beforeEach, describe, expect, it, vi } from "vitest"
import { searchTavily } from "./search"

const results = [
  { title: "First", url: "https://one.com", content: "one", score: 0.9 },
  { title: "Second", url: "https://two.com", content: "two", score: 0.5 },
]

function mockFetch(response: Partial<Response> | Error) {
  const fetchMock =
    response instanceof Error ? vi.fn().mockRejectedValue(response) : vi.fn().mockResolvedValue(response)
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

describe("searchTavily", () => {
  beforeEach(() => {
    vi.stubEnv("TAVILY_API_KEY", "tvly-test")
  })

  it("skips the search when TAVILY_API_KEY is not set", async () => {
    vi.stubEnv("TAVILY_API_KEY", "")
    const fetchMock = mockFetch({ ok: true })
    expect(await searchTavily("q")).toEqual({ results: "", citations: [] })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("sends the query to Tavily with the API key", async () => {
    const fetchMock = mockFetch({ ok: true, status: 200, json: async () => ({ results: [] }) })
    await searchTavily("what is vitest")

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("https://api.tavily.com/search")
    expect(init.method).toBe("POST")
    expect(init.headers.Authorization).toBe("Bearer tvly-test")
    expect(JSON.parse(init.body)).toMatchObject({ query: "what is vitest", max_results: 5 })
  })

  it("formats numbered results and returns them as citations", async () => {
    mockFetch({ ok: true, status: 200, json: async () => ({ results }) })
    const out = await searchTavily("q")

    expect(out.citations).toEqual(results)
    expect(out.results).toBe(
      "[1] First\nURL: https://one.com\nContent: one\n\n---\n[2] Second\nURL: https://two.com\nContent: two\n",
    )
  })

  it("returns empty results when the response has no results field", async () => {
    mockFetch({ ok: true, status: 200, json: async () => ({}) })
    expect(await searchTavily("q")).toEqual({ results: "", citations: [] })
  })

  it("returns empty results on a non-OK response", async () => {
    mockFetch({ ok: false, status: 500 })
    expect(await searchTavily("q")).toEqual({ results: "", citations: [] })
  })

  it("returns empty results when fetch throws", async () => {
    mockFetch(new Error("network down"))
    expect(await searchTavily("q")).toEqual({ results: "", citations: [] })
  })
})
