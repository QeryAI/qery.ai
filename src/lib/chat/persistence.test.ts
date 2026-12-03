import { beforeEach, describe, expect, it, vi } from "vitest"
import { createSupabaseMock, type SupabaseMock } from "@/test/supabase-mock"

vi.mock("@/lib/supabase/server", () => ({ createClientForRequest: vi.fn() }))

import { createClientForRequest } from "@/lib/supabase/server"
import { ensureChatExists, saveMessageToDatabase } from "./persistence"

const req = new Request("http://localhost/api/chat")
const NOT_FOUND = { code: "PGRST116", message: "no rows" }
const DUPLICATE = { code: "23505", message: "duplicate key" }

let sb: SupabaseMock

beforeEach(() => {
  sb = createSupabaseMock()
  vi.mocked(createClientForRequest).mockReturnValue(sb.client as never)
})

describe("ensureChatExists", () => {
  it("returns exists when the chat belongs to the user", async () => {
    sb.queue({ data: { id: "c1", user_id: "u1" }, error: null })

    expect(await ensureChatExists(req, "c1", "u1")).toEqual({ exists: true })
    expect(sb.callsTo("eq", "chats")).toEqual([
      ["id", "c1"],
      ["user_id", "u1"],
    ])
    expect(sb.callsTo("upsert")).toHaveLength(0)
  })

  it("creates a missing chat with the first 100 chars of the message as title", async () => {
    sb.queue({ data: null, error: NOT_FOUND }, { data: { id: "c1" }, error: null })
    const message = "x".repeat(150)

    expect(await ensureChatExists(req, "c1", "u1", message)).toEqual({ exists: true })

    const [[row, options]] = sb.callsTo("upsert", "chats") as [[Record<string, unknown>, unknown]]
    expect(row).toEqual({
      id: "c1",
      user_id: "u1",
      title: "x".repeat(100),
      starred: false,
      turn_count: 0,
      total_messages: 0,
    })
    expect(options).toEqual({ onConflict: "id", ignoreDuplicates: false })
  })

  it('uses "New Chat" as title when there is no message', async () => {
    sb.queue({ data: null, error: NOT_FOUND }, { data: { id: "c1" }, error: null })
    await ensureChatExists(req, "c1", "u1")
    expect((sb.callsTo("upsert")[0][0] as { title: string }).title).toBe("New Chat")
  })

  it("selects again after a duplicate-key race and succeeds if the chat is there", async () => {
    sb.queue(
      { data: null, error: NOT_FOUND },
      { data: null, error: DUPLICATE },
      { data: { id: "c1", user_id: "u1" }, error: null },
    )
    expect(await ensureChatExists(req, "c1", "u1", "hi")).toEqual({ exists: true })
  })

  it("returns the retry error if the select after a duplicate-key race fails", async () => {
    const retryError = { code: "XX", message: "retry failed" }
    sb.queue({ data: null, error: NOT_FOUND }, { data: null, error: DUPLICATE }, { data: null, error: retryError })
    expect(await ensureChatExists(req, "c1", "u1")).toEqual({ exists: false, error: retryError })
  })

  it("returns other upsert errors", async () => {
    const upsertError = { code: "42501", message: "permission denied" }
    sb.queue({ data: null, error: NOT_FOUND }, { data: null, error: upsertError })
    expect(await ensureChatExists(req, "c1", "u1")).toEqual({ exists: false, error: upsertError })
  })

  it("returns other select errors without trying to create the chat", async () => {
    const selectError = { code: "500", message: "boom" }
    sb.queue({ data: null, error: selectError })
    expect(await ensureChatExists(req, "c1", "u1")).toEqual({ exists: false, error: selectError })
    expect(sb.callsTo("upsert")).toHaveLength(0)
  })

  it("reports a chat that comes back with no data and no error as not accessible", async () => {
    sb.queue({ data: null, error: null })
    const result = await ensureChatExists(req, "c1", "u1")
    expect(result.exists).toBe(false)
    expect((result.error as Error).message).toBe("Chat not accessible")
  })

  it("catches exceptions thrown by the client", async () => {
    vi.mocked(createClientForRequest).mockImplementation(() => {
      throw new Error("no client")
    })
    const result = await ensureChatExists(req, "c1", "u1")
    expect(result.exists).toBe(false)
    expect((result.error as Error).message).toBe("no client")
  })
})

describe("saveMessageToDatabase", () => {
  const base = { chatId: "c1", userId: "u1", turnNumber: 2, messageOrder: 1 }
  const chatExists = { data: { id: "c1", user_id: "u1" }, error: null }

  it("saves a user message with its query length", async () => {
    sb.queue(chatExists, { data: { id: "m1" }, error: null })

    const result = await saveMessageToDatabase(req, {
      ...base,
      role: "user",
      content: "hello",
      modelProvider: "OpenAI",
      modelName: "gpt-4o",
      webSearchUsed: true,
    })

    expect(result).toEqual({ messageId: "m1" })
    const [[row]] = sb.callsTo("insert", "messages") as [[Record<string, unknown>]]
    expect(row).toMatchObject({
      chat_id: "c1",
      role: "user",
      content: "hello",
      turn_number: 2,
      message_order: 1,
      model_provider: "OpenAI",
      model_name: "gpt-4o",
      web_search_used: true,
      user_query_length: 5,
    })
    expect(row).not.toHaveProperty("citations")
    expect(row).not.toHaveProperty("token_count")
  })

  it("saves an assistant message with timing, tokens and citations", async () => {
    sb.queue(chatExists, { data: { id: "m2" }, error: null })
    const citations = [{ url: "https://a.com", title: "A", content: "a", score: 1 }]

    await saveMessageToDatabase(req, {
      ...base,
      role: "assistant",
      content: "answer",
      processingTimeMs: 300,
      generationTimeMs: 200,
      tokenCount: 42,
      citations,
    })

    const [[row]] = sb.callsTo("insert", "messages") as [[Record<string, unknown>]]
    expect(row).toMatchObject({
      role: "assistant",
      web_search_used: false,
      processing_time_ms: 300,
      generation_time_ms: 200,
      token_count: 42,
      citations,
    })
    expect(row).not.toHaveProperty("user_query_length")
  })

  it("defaults assistant citations to an empty array", async () => {
    sb.queue(chatExists, { data: { id: "m2" }, error: null })
    await saveMessageToDatabase(req, { ...base, role: "assistant", content: "answer" })
    expect((sb.callsTo("insert")[0][0] as { citations: unknown }).citations).toEqual([])
  })

  it("names the chat after a user message but not after an assistant one", async () => {
    sb.queue({ data: null, error: NOT_FOUND }, { data: { id: "c1" }, error: null }, { data: { id: "m1" }, error: null })
    await saveMessageToDatabase(req, { ...base, role: "user", content: "my question" })
    expect((sb.callsTo("upsert")[0][0] as { title: string }).title).toBe("my question")

    sb = createSupabaseMock()
    vi.mocked(createClientForRequest).mockReturnValue(sb.client as never)
    sb.queue({ data: null, error: NOT_FOUND }, { data: { id: "c1" }, error: null }, { data: { id: "m2" }, error: null })
    await saveMessageToDatabase(req, { ...base, role: "assistant", content: "answer" })
    expect((sb.callsTo("upsert")[0][0] as { title: string }).title).toBe("New Chat")
  })

  it("does not insert when the chat is not accessible", async () => {
    const selectError = { code: "500", message: "boom" }
    sb.queue({ data: null, error: selectError })

    expect(await saveMessageToDatabase(req, { ...base, role: "user", content: "hi" })).toEqual({ error: selectError })
    expect(sb.callsTo("insert")).toHaveLength(0)
  })

  it("returns the insert error", async () => {
    const insertError = { code: "23502", message: "null value", details: "", hint: "" }
    sb.queue(chatExists, { data: null, error: insertError })
    expect(await saveMessageToDatabase(req, { ...base, role: "user", content: "hi" })).toEqual({ error: insertError })
  })

  it("returns an error when the insert returns no id", async () => {
    sb.queue(chatExists, { data: null, error: null })
    const result = await saveMessageToDatabase(req, { ...base, role: "user", content: "hi" })
    expect((result.error as Error).message).toBe("No data returned from database insert")
  })
})
