import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createSupabaseMock, type SupabaseMock } from "@/test/supabase-mock"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))

import { createClient } from "@/lib/supabase/server"
import { checkIfUserExists, handleAuthStateChange } from "./auth-helpers"

const NOW = new Date("2026-06-01T12:00:00.000Z")
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000).toISOString()

let sb: SupabaseMock

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  sb = createSupabaseMock()
  vi.mocked(createClient).mockResolvedValue(sb.client as never)
})

afterEach(() => {
  vi.useRealTimers()
})

describe("checkIfUserExists", () => {
  it("is true when a profile exists for the email", async () => {
    sb.queue({ data: { id: "u1" }, error: null })
    expect(await checkIfUserExists("a@b.co")).toBe(true)
    expect(sb.callsTo("eq", "profiles")).toEqual([["email", "a@b.co"]])
  })

  it("is false when the lookup errors or finds nothing", async () => {
    sb.queue({ data: null, error: { code: "PGRST116" } })
    expect(await checkIfUserExists("a@b.co")).toBe(false)
  })
})

describe("handleAuthStateChange", () => {
  it("welcomes a user who has no profile yet", async () => {
    sb.queue({ data: null, error: null })

    await handleAuthStateChange("SIGNED_IN", "u1", "a@b.co")

    expect(sb.callsTo("upsert", "profiles")).toEqual([
      [{ id: "u1", email: "a@b.co", welcome_email_sent: true, created_at: NOW.toISOString() }],
    ])
  })

  it("welcomes a user whose profile was created in the last 5 minutes", async () => {
    sb.queue({ data: { created_at: minutesAgo(2), welcome_email_sent: false }, error: null })
    await handleAuthStateChange("SIGNED_IN", "u1", "a@b.co")
    expect(sb.callsTo("upsert")).toHaveLength(1)
  })

  it("does not welcome a recent user twice", async () => {
    sb.queue({ data: { created_at: minutesAgo(2), welcome_email_sent: true }, error: null })
    await handleAuthStateChange("SIGNED_IN", "u1", "a@b.co")
    expect(sb.callsTo("upsert")).toHaveLength(0)
  })

  it("does not welcome a returning user", async () => {
    sb.queue({ data: { created_at: minutesAgo(10), welcome_email_sent: false }, error: null })
    await handleAuthStateChange("SIGNED_IN", "u1", "a@b.co")
    expect(sb.callsTo("upsert")).toHaveLength(0)
  })

  it.each(["SIGNED_OUT", "TOKEN_REFRESHED", "USER_UPDATED"])("ignores %s", async (event) => {
    await handleAuthStateChange(event, "u1", "a@b.co")
    expect(createClient).not.toHaveBeenCalled()
  })
})
