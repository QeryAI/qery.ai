import { createServerClient } from "@supabase/ssr"

export const createClient = async () => {
  // Check for required environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  console.log("🔍 Server Supabase config check:", {
    hasUrl: !!supabaseUrl,
    hasKey: !!supabaseAnonKey,
    url: supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : "undefined",
  })

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("❌ Missing Supabase environment variables on server:", {
      NEXT_PUBLIC_SUPABASE_URL: supabaseUrl ? "✅ Set" : "❌ Missing",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey ? "✅ Set" : "❌ Missing",
    })

    // Return a mock client that will fail gracefully
    return {
      auth: {
        getSession: () => Promise.resolve({ data: { session: null }, error: { message: "Supabase not configured" } }),
        getUser: () => Promise.resolve({ data: { user: null }, error: { message: "Supabase not configured" } }),
        exchangeCodeForSession: () =>
          Promise.resolve({ data: { session: null, user: null }, error: { message: "Supabase not configured" } }),
        signInWithOtp: () => Promise.resolve({ error: { message: "Supabase not configured" } }),
        signInWithOAuth: () => Promise.resolve({ error: { message: "Supabase not configured" } }),
        signOut: () => Promise.resolve({ error: { message: "Supabase not configured" } }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
            order: () => ({
              limit: () => Promise.resolve({ data: [], error: { message: "Supabase not configured" } }),
            }),
          }),
        }),
        insert: () => ({
          select: () => ({
            single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
          }),
        }),
        update: () => Promise.resolve({ error: { message: "Supabase not configured" } }),
        delete: () => Promise.resolve({ error: { message: "Supabase not configured" } }),
        upsert: () => Promise.resolve({ error: { message: "Supabase not configured" } }),
      }),
    } as any
  }

  // Dynamically import cookies only when we're in a server context
  let cookieStore: any = null
  try {
    const { cookies } = await import("next/headers")
    cookieStore = await cookies()
    console.log("✅ Successfully imported cookies")
  } catch (error: any) {
    console.warn("⚠️ Could not import next/headers, using fallback cookie handling:", error?.message)
  }

  console.log("✅ Creating server Supabase client with valid config")

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        if (cookieStore) {
          try {
            const cookie = cookieStore.get(name)
            return cookie?.value
          } catch (error) {
            console.log("Cookie get error:", error)
            return undefined
          }
        }
        return undefined
      },
      set(name: string, value: string, options: any) {
        if (cookieStore) {
          try {
            cookieStore.set({ name, value, ...options })
          } catch (error) {
            console.log("Cookie setting error:", error)
          }
        }
      },
      remove(name: string, options: any) {
        if (cookieStore) {
          try {
            cookieStore.set({ name, value: "", ...options })
          } catch (error) {
            console.log("Cookie removal error:", error)
          }
        }
      },
    },
  })
}

// Synchronous version for contexts where async is not possible
export const createClientSync = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("❌ Missing Supabase environment variables on server")
    return {
      auth: {
        getSession: () => Promise.resolve({ data: { session: null }, error: { message: "Supabase not configured" } }),
        getUser: () => Promise.resolve({ data: { user: null }, error: { message: "Supabase not configured" } }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
            order: () => ({
              limit: () => Promise.resolve({ data: [], error: { message: "Supabase not configured" } }),
            }),
          }),
        }),
        insert: () => ({
          select: () => ({
            single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
          }),
        }),
      }),
    } as any
  }

  // For API routes, we can use a simpler approach without cookies for basic operations
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get() {
        return undefined
      },
      set() {},
      remove() {},
    },
  })
}
