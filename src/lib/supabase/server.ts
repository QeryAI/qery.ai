import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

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

  console.log("✅ Creating server Supabase client with valid config")

  const cookieStore = await cookies()

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        const allCookies = cookieStore.getAll()
        console.log(
          "🍪 Getting all cookies:",
          allCookies.map((c) => `${c.name}=${c.value ? "present" : "empty"}`),
        )
        return allCookies
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            console.log(`🍪 Setting cookie ${name}`)
            cookieStore.set(name, value, options)
          })
        } catch (error) {
          console.log("🍪 Cookie setting error:", error)
        }
      },
    },
  })
}

// Synchronous version for API routes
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

  console.log("🔧 Creating sync server client for API routes")

  // For API routes, we need to handle cookies synchronously
  // This is a limitation but we'll work around it
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        // In API routes, we can't access cookies synchronously
        // We'll need to pass them explicitly or use a different approach
        console.log("🍪 Sync client: Cannot access cookies synchronously")
        return []
      },
      setAll() {
        console.log("🍪 Sync client: Cannot set cookies synchronously")
      },
    },
  })
}

// New function specifically for API routes that can handle the request
export const createClientForRequest = (request: Request) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("❌ Missing Supabase environment variables")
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

  console.log("🔧 Creating server client for API request")

  // Parse cookies from the request
  const cookieHeader = request.headers.get("cookie") || ""
  const cookies = new Map<string, string>()

  if (cookieHeader) {
    cookieHeader.split(";").forEach((cookie) => {
      const [name, ...rest] = cookie.trim().split("=")
      if (name && rest.length > 0) {
        cookies.set(name, rest.join("="))
      }
    })
  }

  console.log(
    "🍪 Parsed cookies:",
    Array.from(cookies.keys()).map((name) => `${name}=${cookies.get(name) ? "present" : "empty"}`),
  )

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return Array.from(cookies.entries()).map(([name, value]) => ({
          name,
          value,
        }))
      },
      setAll(cookiesToSet) {
        // In API routes, we can't set cookies directly
        // The response would need to handle this
        console.log("🍪 API route: Cannot set cookies directly, would need response object")
      },
    },
  })
}
