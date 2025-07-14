import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export const createClient = () => {
  // Check for required environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("⚠️ Supabase environment variables not found. Auth features will be disabled.")
    // Return a mock client for build/development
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
          eq: () => ({ single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }) }),
        }),
        upsert: () => Promise.resolve({ error: { message: "Supabase not configured" } }),
      }),
    } as any
  }

  const cookieStore = cookies()

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
      set(name: string, value: string, options: any) {
        try {
          cookieStore.set({ name, value, ...options })
        } catch (error) {
          // Handle cookie setting errors in server components
          console.log("Cookie setting error:", error)
        }
      },
      remove(name: string, options: any) {
        try {
          cookieStore.set({ name, value: "", ...options })
        } catch (error) {
          // Handle cookie removal errors in server components
          console.log("Cookie removal error:", error)
        }
      },
    },
  })
}
