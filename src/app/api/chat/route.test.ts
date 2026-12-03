import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createSupabaseMock, type SupabaseMock } from "@/test/supabase-mock"

vi.mock("ai", () => ({ streamText: vi.fn() }))
vi.mock("@/lib/supabase/server", () => ({ createClientForRequest: vi.fn() }))
vi.mock("@/lib/chat/search", () => ({ searchTavily: vi.fn() }))
vi.mock("@/lib/chat/providers", () => ({ getModelProvider: vi.fn() }))
vi.mock("@/lib/chat/persistence", () => ({ saveMessageToDatabase: vi.fn() }))

import { streamText } from "ai"
import { createClientForRequest } from "@/lib/supabase/server"
import { searchTavily } from "@/lib/chat/search"
import { getModelProvider } from "@/lib/chat/providers"
import { saveMessageToDatabase } from "@/lib/chat/persistence"
import { POST } from "./route"

const user = { id: "u1", email: "u@example.com" }
const fakeModel = { modelId: "gpt-4o" }
let sb: SupabaseMock

function post(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

const validBody = { chatId: "c1", model: "gpt-4o", messages: [{ role: "user", content: "What is Vitest?" }] }

/** Options passed to the most recent streamText call. */
function streamOptions() {
  return vi.mocked(streamText).mock.calls.at(-1)![0] as unknown as {
    model: unknown
    messages: Array<{ role: string; content: string }>
    onFinish: (r: { text?: string; usage?: { totalTokens: number } }) => Promise<void>
  }
}

beforeEach(() => {
  sb = createSupabaseMock()
  sb.client.auth.getUser.mockResolvedValue({ data: { user }, error: null })
  vi.mocked(createClientForRequest).mockReturnValue(sb.client as never)
  vi.mocked(getModelProvider).mockReturnValue({ provider: fakeModel, providerName: "OpenAI" } as never)
  vi.mocked(saveMessageToDatabase).mockResolvedValue({ messageId: "m1" })
  vi.mocked(searchTavily).mockResolvedValue({ results: "", citations: [] })
  vi.mocked(streamText).mockReturnValue({ toDataStreamResponse: () => new Response("stream") } as never)
})

afterEach(() => {
  vi.useRealTimers()
})

describe("POST /api/chat: validation", () => {
  it.each([
    ["messages is missing", { chatId: "c1" }, "Invalid messages format"],
    ["messages is not an array", { chatId: "c1", messages: "hi" }, "Invalid messages format"],
    ["chatId is missing", { messages: [{ role: "user", content: "hi" }] }, "Chat ID is required"],
  ])("returns 400 when %s", async (_, body, error) => {
    const res = await POST(post(body))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error })
  })

  it("returns 400 when the last message is blank", async () => {
    const res = await POST(post({ chatId: "c1", messages: [{ role: "user", content: "   " }] }))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: "Message content is required" })
  })

  it("returns 500 when the body is not JSON", async () => {
    const res = await POST(new Request("http://localhost/api/chat", { method: "POST", body: "{nope" }))
    expect(res.status).toBe(500)
    expect((await res.json()).error).toBe("Failed to process request")
  })
})

describe("POST /api/chat: authentication", () => {
  it("returns 401 after three failed attempts", async () => {
    vi.useFakeTimers()
    sb.client.auth.getUser.mockResolvedValue({ data: { user: null }, error: { message: "JWT expired" } })

    const pending = POST(post(validBody))
    await vi.runAllTimersAsync()
    const res = await pending

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: "Authentication failed", details: "JWT expired", attempts: 3 })
    expect(sb.client.auth.getUser).toHaveBeenCalledTimes(3)
  })

  it("succeeds when a retry authenticates", async () => {
    vi.useFakeTimers()
    sb.client.auth.getUser
      .mockResolvedValueOnce({ data: { user: null }, error: { message: "flaky" } })
      .mockResolvedValueOnce({ data: { user }, error: null })

    const pending = POST(post(validBody))
    await vi.runAllTimersAsync()
    const res = await pending

    expect(res.status).toBe(200)
    expect(sb.client.auth.getUser).toHaveBeenCalledTimes(2)
  })

  it("returns 401 when there is no session", async () => {
    sb.client.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    const res = await POST(post(validBody))
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: "Authentication required", attempts: 3 })
  })
})

describe("POST /api/chat: generation", () => {
  it("saves the user message, then streams the answer", async () => {
    const messages = [
      { role: "user", content: "first" },
      { role: "assistant", content: "reply" },
      { role: "user", content: "second" },
    ]
    const res = await POST(post({ ...validBody, messages, webSearch: false }))

    expect(res.status).toBe(200)
    expect(await res.text()).toBe("stream")
    expect(searchTavily).not.toHaveBeenCalled()
    expect(saveMessageToDatabase).toHaveBeenCalledWith(expect.any(Request), {
      chatId: "c1",
      userId: "u1",
      role: "user",
      content: "second",
      turnNumber: 2,
      messageOrder: 1,
      modelProvider: "OpenAI",
      modelName: "gpt-4o",
      webSearchUsed: false,
    })

    const opts = streamOptions()
    expect(opts.model).toBe(fakeModel)
    expect(opts.messages[0]).toEqual({
      role: "system",
      content: "You are a helpful AI assistant. Provide accurate and helpful responses.",
    })
    expect(opts.messages.slice(1)).toEqual(messages)
  })

  it("defaults to gpt-4o when no model is sent", async () => {
    await POST(post({ chatId: "c1", messages: validBody.messages }))
    expect(getModelProvider).toHaveBeenCalledWith("gpt-4o")
  })

  it("adds web search results to the system prompt when web search is on", async () => {
    vi.mocked(searchTavily).mockResolvedValue({
      results: "[1] Vitest\nURL: https://vitest.dev\nContent: fast",
      citations: [{ url: "https://vitest.dev", title: "Vitest", content: "fast", score: 1 }],
    })

    await POST(post({ ...validBody, webSearch: true }))

    expect(searchTavily).toHaveBeenCalledWith("What is Vitest?")
    const system = streamOptions().messages[0].content
    expect(system).toContain("Web Search Results:")
    expect(system).toContain("[1] Vitest\nURL: https://vitest.dev")
  })

  it("keeps the default prompt when web search finds nothing", async () => {
    await POST(post({ ...validBody, webSearch: true }))
    expect(streamOptions().messages[0].content).not.toContain("Web Search Results")
  })

  it("returns 500 and does not call the model when the user message cannot be saved", async () => {
    vi.mocked(saveMessageToDatabase).mockResolvedValue({ error: new Error("insert failed") })

    const res = await POST(post(validBody))

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: "Failed to save user message", details: "insert failed" })
    expect(streamText).not.toHaveBeenCalled()
  })

  it("returns 500 when the model provider is not configured", async () => {
    vi.mocked(getModelProvider).mockImplementation(() => {
      throw new Error("OpenAI API key not configured.")
    })
    const res = await POST(post(validBody))
    expect(res.status).toBe(500)
    expect((await res.json()).details).toBe("OpenAI API key not configured.")
  })

  it("saves the assistant message with citations when the stream finishes", async () => {
    const citations = [{ url: "https://vitest.dev", title: "Vitest", content: "fast", score: 1 }]
    vi.mocked(searchTavily).mockResolvedValue({ results: "ctx", citations })

    await POST(post({ ...validBody, webSearch: true }))
    vi.mocked(saveMessageToDatabase).mockClear()
    await streamOptions().onFinish({ text: "Vitest is a test runner [1]", usage: { totalTokens: 99 } })

    expect(saveMessageToDatabase).toHaveBeenCalledWith(
      expect.any(Request),
      expect.objectContaining({
        role: "assistant",
        content: "Vitest is a test runner [1]",
        turnNumber: 1,
        messageOrder: 2,
        webSearchUsed: true,
        tokenCount: 99,
        citations,
        processingTimeMs: expect.any(Number),
        generationTimeMs: expect.any(Number),
      }),
    )
  })

  it("does not save an empty assistant message", async () => {
    await POST(post(validBody))
    vi.mocked(saveMessageToDatabase).mockClear()
    await streamOptions().onFinish({ text: "" })
    expect(saveMessageToDatabase).not.toHaveBeenCalled()
  })
})
