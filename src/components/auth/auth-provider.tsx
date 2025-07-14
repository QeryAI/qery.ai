"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { User } from "@supabase/supabase-js"

type AuthContextType = {
  user: User | null
  loading: boolean
  signInWithEmail: (email: string) => Promise<{ error: any }>
  signInWithGoogle: () => Promise<{ error: any }>
  signOut: () => Promise<{ error: any }>
  clearAuthState: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  // Check if Supabase is properly configured
  const isSupabaseConfigured = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  useEffect(() => {
    console.log("🔄 AuthProvider initializing...")

    // If Supabase is not configured, set loading to false and return
    if (!isSupabaseConfigured) {
      console.warn("⚠️ Supabase not configured, auth features disabled")
      setLoading(false)
      return
    }

    let mounted = true

    // Function to check for auth success flag and refresh session
    const checkAuthSuccess = async () => {
      if (typeof window !== "undefined") {
        const authSuccess = document.cookie.includes("auth-success=true")
        if (authSuccess) {
          console.log("🎉 Auth success flag detected, refreshing session...")
          // Clear the flag
          document.cookie = "auth-success=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"

          // Force session refresh
          const {
            data: { session },
            error,
          } = await supabase.auth.getSession()
          if (session && !error && mounted) {
            console.log("✅ Session refreshed successfully:", session.user.email)
            setUser(session.user)
            setLoading(false)
            return true
          }
        }
      }
      return false
    }

    // Get initial session with retry logic
    const getInitialSession = async () => {
      try {
        console.log("🔍 Getting initial session...")

        // First check for auth success flag
        const authSuccessHandled = await checkAuthSuccess()
        if (authSuccessHandled) return

        // Regular session check
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error) {
          console.error("❌ Error getting session:", error)
        } else if (session?.user) {
          console.log("✅ Initial session found for:", session.user.email)
          if (mounted) {
            setUser(session.user)
          }
        } else {
          console.log("ℹ️ No initial session found")
          if (mounted) {
            setUser(null)
          }
        }
      } catch (error) {
        console.error("❌ Error in getInitialSession:", error)
        if (mounted) {
          setUser(null)
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    // Initial session check with delay to ensure DOM is ready
    const timer = setTimeout(getInitialSession, 100)

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (
        event: import("@supabase/supabase-js").AuthChangeEvent,
        session: import("@supabase/supabase-js").Session | null
      ) => {
        console.log("🔐 Auth state changed:", event, session?.user?.email || "no user")

      if (!mounted) return

      if (session?.user) {
        console.log("✅ User authenticated:", session.user.email)
        setUser(session.user)
      } else {
        console.log("❌ No user in session")
        setUser(null)
      }

      setLoading(false)

      // Handle specific events
      if (event === "SIGNED_IN" && session?.user) {
        console.log("🎉 User signed in successfully")
      } else if (event === "SIGNED_OUT") {
        console.log("👋 User signed out")
      } else if (event === "TOKEN_REFRESHED") {
        console.log("🔄 Token refreshed")
      }
    })

    // Listen for storage events (for cross-tab auth sync)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "supabase.auth.token" && e.newValue) {
        console.log("🔄 Auth token changed in another tab, refreshing...")
        supabase.auth.getSession().then(({ data }: { data: { session: import("@supabase/supabase-js").Session | null } }) => {
          const { session } = data;
          if (session?.user && mounted) {
            setUser(session.user)
          }
        })
      }

      // Handle auth retry events
      if (e.key === "auth-retry") {
        console.log("🔄 Auth retry detected, refreshing session...")
        supabase.auth.getSession().then(({ data }: { data: { session: import("@supabase/supabase-js").Session | null } }) => {
          const { session } = data;
          if (session?.user && mounted) {
            setUser(session.user)
            setLoading(false)
          }
        })
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorageChange)
    }

    // Listen for auth success in other tabs
    const checkAuthInterval = setInterval(async () => {
      if (typeof window !== "undefined" && document.cookie.includes("auth-success=true")) {
        await checkAuthSuccess()
      }
    }, 1000)

    return () => {
      mounted = false
      clearTimeout(timer)
      clearInterval(checkAuthInterval)
      console.log("🧹 Cleaning up auth subscription")
      subscription.unsubscribe()
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handleStorageChange)
      }
    }
  }, [supabase.auth, isSupabaseConfigured])

  const clearAuthState = async () => {
    try {
      // Clear browser storage
      if (typeof window !== "undefined") {
        localStorage.removeItem("supabase.auth.token")
        sessionStorage.clear()

        // Clear all supabase-related items
        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith("sb-") || key.includes("supabase")) {
            localStorage.removeItem(key)
          }
        })

        // Clear auth cookies
        document.cookie = "sb-access-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"
        document.cookie = "sb-refresh-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"
        document.cookie = "auth-success=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"
      }
    } catch (error) {
      console.error("Error clearing auth state:", error)
    }
  }

  const signInWithEmail = async (email: string) => {
    if (!isSupabaseConfigured) {
      return { error: { message: "Authentication not configured" } }
    }

    try {
      console.log("📧 Sending magic link to:", email)

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          shouldCreateUser: true,
        },
      })

      if (error) {
        console.error("❌ Error sending magic link:", error)
      } else {
        console.log("✅ Magic link sent successfully")
      }

      return { error }
    } catch (error) {
      console.error("❌ Error in signInWithEmail:", error)
      return { error }
    }
  }

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured) {
      return { error: { message: "Authentication not configured" } }
    }

    try {
      console.log("🔍 Initiating Google OAuth...")

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      })

      if (error) {
        console.error("❌ Error with Google OAuth:", error)
      }

      return { error }
    } catch (error) {
      console.error("❌ Error in signInWithGoogle:", error)
      return { error }
    }
  }

  const signOut = async () => {
    if (!isSupabaseConfigured) {
      return { error: { message: "Authentication not configured" } }
    }

    try {
      console.log("👋 Signing out user...")

      const { error } = await supabase.auth.signOut()

      // Always clear auth state, even if signOut has an error
      await clearAuthState()

      if (error) {
        console.error("❌ Error signing out:", error)
      } else {
        console.log("✅ User signed out successfully, staying on current page")
      }

      // Don't redirect - let the page handle the auth state change
      return { error }
    } catch (error) {
      console.error("❌ Error in signOut:", error)
      await clearAuthState()
      return { error }
    }
  }

  // Debug current state
  useEffect(() => {
    console.log("🔍 Auth state debug:", {
      hasUser: !!user,
      userEmail: user?.email,
      loading,
      isSupabaseConfigured,
    })
  }, [user, loading, isSupabaseConfigured])

  const value = {
    user,
    loading,
    signInWithEmail,
    signInWithGoogle,
    signOut,
    clearAuthState,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
