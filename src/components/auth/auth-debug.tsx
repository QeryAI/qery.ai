"use client"

import { useAuth } from "./auth-provider"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

export function AuthDebug() {
  const { user, loading } = useAuth()
  const supabase = createClient()

  const checkSession = async () => {
    const { data, error } = await supabase.auth.getSession()
    console.log("🔍 Manual session check:", { data, error })
  }

  const checkUser = async () => {
    const { data, error } = await supabase.auth.getUser()
    console.log("🔍 Manual user check:", { data, error })
  }

  if (process.env.NODE_ENV !== "development") return null

  return (
    <div className="fixed bottom-4 right-4 bg-black text-white p-4 rounded text-xs max-w-xs">
      <h3 className="font-bold mb-2">Auth Debug</h3>
      <p>Loading: {loading ? "Yes" : "No"}</p>
      <p>User: {user ? user.email : "None"}</p>
      <p>User ID: {user?.id || "None"}</p>
      <div className="mt-2 space-x-2">
        <Button size="sm" onClick={checkSession}>
          Check Session
        </Button>
        <Button size="sm" onClick={checkUser}>
          Check User
        </Button>
      </div>
    </div>
  )
}
