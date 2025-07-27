"use client"
import { useEffect } from "react"
import { useAuth } from "@/components/auth/auth-provider"
import { SearchInput } from "@/components/search-input"

export default function SearchPage() {
  const { user, loading } = useAuth()

  // Debug auth state
  useEffect(() => {
    console.log("🔍 Search page auth state:", {
      hasUser: !!user,
      userEmail: user?.email,
      loading,
    })
  }, [user, loading])

  // Show loading state with spinner
  if (loading) {
    return (
      <div className="flex flex-col flex-grow items-center justify-center p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-grow items-center justify-center p-4 text-center">
      <h1 className="text-bold text-lg md:text-xl xl:text-2xl mb-4 md:whitespace-nowrap">
        {user ? `Welcome back, ${user.email?.split("@")[0]}!` : "Ask anything"}
      </h1>

      <SearchInput mode="search" className="w-full max-w-2xl mx-auto" />
    </div>
  )
}
