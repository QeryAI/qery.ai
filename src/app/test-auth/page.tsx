"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

export default function TestAuth() {
  const [authState, setAuthState] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    const checkAuth = async () => {
      console.log("🧪 Testing auth state...")

      // Check session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      console.log("🧪 Session check:", { sessionData, sessionError })

      // Check user
      const { data: userData, error: userError } = await supabase.auth.getUser()
      console.log("🧪 User check:", { userData, userError })

      setAuthState({
        session: sessionData.session,
        user: userData.user,
        sessionError,
        userError,
        hasSession: !!sessionData.session,
        hasUser: !!userData.user,
      })
      setLoading(false)
    }

    checkAuth()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (
        event: import('@supabase/supabase-js').AuthChangeEvent,
        session: import('@supabase/supabase-js').Session | null
      ) => {
        console.log("🧪 Auth state changed:", event, session?.user?.email)
        checkAuth()
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const testMagicLink = async () => {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email: "test@example.com",
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      console.error("Magic link error:", error)
      alert("Error: " + error.message + "Update the email in the code to your own address")
    } else {
      alert("Magic link sent! Check your email.")
    }
  }

  if (loading) {
    return <div className="p-8">Loading auth test...</div>
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Auth Test Page</h1>

      <div className="space-y-4">
        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded">
          <h2 className="font-semibold mb-2">Auth State:</h2>
          <pre className="text-sm overflow-auto">{JSON.stringify(authState, null, 2)}</pre>
        </div>

        <div className="space-x-2">
          <Button onClick={testMagicLink}>Test Magic Link</Button>

          <Button onClick={() => window.location.reload()}>Refresh Page</Button>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded">
          <h3 className="font-semibold mb-2">Instructions:</h3>
          <ol className="list-decimal list-inside space-y-1 text-sm">
            <li>Click "Test Magic Link" to send a test email</li>
            <li>Check the browser console for detailed logs</li>
            <li>Try the auth callback URL manually if needed</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
