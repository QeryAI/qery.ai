import { vi } from "vitest"

type QueryResult = { data?: unknown; error?: unknown }

const CHAIN_METHODS = ["select", "eq", "order", "upsert", "insert", "update", "delete"] as const

export type RecordedCall = { table: string; method: string; args: unknown[] }

/**
 * Minimal chainable fake of the Supabase client.
 *
 * Every query (a chain ending in `.single()` or awaited directly) takes the next result
 * from the queue passed to `queue()`, in order. Each chained call is recorded in `calls`.
 */
export function createSupabaseMock() {
  const results: QueryResult[] = []
  const calls: RecordedCall[] = []

  const next = (): QueryResult => results.shift() ?? { data: null, error: null }

  const from = vi.fn((table: string) => {
    const builder: Record<string, unknown> = {}
    for (const method of CHAIN_METHODS) {
      builder[method] = vi.fn((...args: unknown[]) => {
        calls.push({ table, method, args })
        return builder
      })
    }
    builder.single = vi.fn(() => Promise.resolve(next()))
    builder.then = (resolve: (v: QueryResult) => unknown, reject: (e: unknown) => unknown) =>
      Promise.resolve(next()).then(resolve, reject)
    return builder
  })

  const client = {
    from,
    auth: { getUser: vi.fn() },
  }

  return {
    client,
    calls,
    /** Queue results for the next queries, in order. */
    queue(...r: QueryResult[]) {
      results.push(...r)
    },
    /** Arguments of every call to `method` (optionally on one table). */
    callsTo(method: string, table?: string) {
      return calls.filter((c) => c.method === method && (!table || c.table === table)).map((c) => c.args)
    },
  }
}

export type SupabaseMock = ReturnType<typeof createSupabaseMock>
