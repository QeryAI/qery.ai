import { beforeEach, describe, expect, it, vi } from "vitest"
import { createSupabaseMock, type SupabaseMock } from "@/test/supabase-mock"

vi.mock("@/lib/supabase/server", () => ({ createClientForRequest: vi.fn() }))

import { createClientForRequest } from "@/lib/supabase/server"
import { GET } from "./route"

let sb: SupabaseMock

const get = (chatId = "c1") =>
  GET(new Request(`http://localhost/api/chat/${chatId}`), { params: Promise.resolve({ chatId }) })

beforeEach(() => {
  sb = createSupabaseMock()
  sb.client.auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null })
  vi.mocked(createClientForRequest).mockReturnValue(sb.client as never)
})

describe("GET /api/chat/[chatId]", () => {
  it("returns 401 without a user", async () => {
    sb.client.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    const res = await get()
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: "Authentication required" })
  })

  it("returns 401 on an auth error", async () => {
    sb.client.auth.getUser.mockResolvedValue({ data: { user: null }, error: { message: "bad token" } })
    expect((await get()).status).toBe(401)
  })

  it("returns an empty New Chat when the chat does not exist yet", async () => {
    sb.queue({ data: null, error: { code: "PGRST116" } })
    const res = await get("new-id")
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ chat: { id: "new-id", title: "New Chat" }, messages: [] })
  })

  it("returns 404 on other chat errors", async () => {
    sb.queue({ data: null, error: { code: "42501" } })
    expect((await get()).status).toBe(404)
  })

  it("only looks up chats owned by the user", async () => {
    sb.queue({ data: { id: "c1", title: "T", user_id: "u1" }, error: null }, { data: [], error: null })
    await get()
    expect(sb.callsTo("eq", "chats")).toEqual([
      ["id", "c1"],
      ["user_id", "u1"],
    ])
  })

  it("returns 500 when messages fail to load", async () => {
    sb.queue({ data: { id: "c1", title: "T", user_id: "u1" }, error: null }, { data: null, error: { message: "x" } })
    const res = await get()
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: "Failed to load messages" })
  })

  it("returns messages in useChat format, ordered by turn and position", async () => {
    const citations = [{ url: "https://a.com", title: "A", content: "a" }]
    sb.queue(
      { data: { id: "c1", title: "My chat", user_id: "u1" }, error: null },
      {
        data: [
          {
            id: "m1",
            role: "user",
            content: "q",
            created_at: "2026-01-01T00:00:00.000Z",
            model_name: "gpt-4o",
            model_provider: "OpenAI",
            web_search_used: true,
            citations: null,
            turn_number: 1,
          },
          {
            id: "m2",
            role: "assistant",
            content: "a",
            created_at: "2026-01-01T00:00:01.000Z",
            web_search_used: true,
            citations,
          },
        ],
        error: null,
      },
    )

    const res = await get()
    const body = await res.json()

    expect(sb.callsTo("order", "messages")).toEqual([
      ["turn_number", { ascending: true }],
      ["message_order", { ascending: true }],
    ])
    expect(body.chat).toEqual({ id: "c1", title: "My chat" })
    expect(body.messages).toEqual([
      {
        id: "m1",
        role: "user",
        content: "q",
        createdAt: "2026-01-01T00:00:00.000Z",
        model_name: "gpt-4o",
        model_provider: "OpenAI",
        web_search_used: true,
        citations: null,
      },
      {
        id: "m2",
        role: "assistant",
        content: "a",
        createdAt: "2026-01-01T00:00:01.000Z",
        web_search_used: true,
        citations,
      },
    ])
    // Internal columns are not exposed.
    expect(body.messages[0]).not.toHaveProperty("turn_number")
  })
})
