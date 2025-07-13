"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { LoginModal } from "@/components/auth/login-modal"
import { useAuth } from "@/components/auth/auth-provider"

export default function MagicLinkHandler() {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading")
  const [errorMessage, setErrorMessage] = useState("")
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const { clearAuthState } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const code = searchParams.get("code")
  const next = searchParams.get("next") || "/search"

  useEffect(() => {
    const handleMagicLink = async () => {
      if (!code) {
        setStatus("error")
        setErrorMessage("No authentication code provided")
        return
      }

      try {
        console.log("🔗 Handling magic link...")
        const supabase = createClient()

        // Try to exchange the code for a session
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)

        if (error) {
          console.error("❌ Error exchanging code:", error.message)

          // Check if this is a cross-browser/session error
          if (
            error.message.includes("invalid request") ||
            error.message.includes("code verifier") ||
            error.message.includes("both auth code and refresh token are required") ||
            error.message.includes("code challenge")
          ) {
            setStatus("error")
            setErrorMessage("cross-browser")
            return
          }

          setStatus("error")
          setErrorMessage(error.message)
          return
        }

        if (data.session && data.user) {
          console.log("✅ Magic link authentication successful:", data.user.email)
          setStatus("success")

          // Set success flag for cross-tab sync
          document.cookie = "auth-success=true; path=/; max-age=60"

          // Redirect after a short delay
          setTimeout(() => {
            router.push(next)
          }, 1000)
        } else {
          setStatus("error")
          setErrorMessage("Failed to establish session")
        }
      } catch (error) {
        console.error("❌ Unexpected error:", error)
        setStatus("error")
        setErrorMessage("An unexpected error occurred")
      }
    }

    handleMagicLink()
  }, [code, next, router])

  const handleClearDataAndRetry = async () => {
    // Clear all browser storage
    if (typeof window !== "undefined") {
      localStorage.clear()
      sessionStorage.clear()

      // Clear cookies (best effort)
      document.cookie.split(";").forEach((c) => {
        const eqPos = c.indexOf("=")
        const name = eqPos > -1 ? c.substr(0, eqPos) : c
        document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/"
      })
    }

    await clearAuthState()
    setLoginModalOpen(true)
  }

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="max-w-md text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <h1 className="text-2xl font-bold">Signing you in...</h1>
          <p className="text-muted-foreground">Please wait while we authenticate your login link.</p>
        </div>
      </div>
    )
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="max-w-md text-center space-y-4">
          <div className="text-green-600 text-6xl">✅</div>
          <h1 className="text-2xl font-bold text-green-600">Login Successful!</h1>
          <p className="text-muted-foreground">You have been successfully authenticated. Redirecting...</p>
        </div>
      </div>
    )
  }

  // Error state
  const isCrossBrowserError = errorMessage === "cross-browser"
  const isSessionError = errorMessage === "Failed to establish session"
  const isCodeError = errorMessage === "No authentication code provided"

  const getWhyThisHappens = () => {
    if (isCrossBrowserError) {
      return [
        "You requested the login link in incognito mode, and opened the link in a regular browser window",
        "You requested the link in a regular browser window, and opened the link in incognito mode",
        "You opened the login link in a different browser entirely",
        "This is a security feature to protect your account",
      ]
    } else if (isSessionError) {
      return [
        "The authentication server couldn't create a session",
        "There might be a temporary server issue",
        "Your browser might be blocking authentication cookies",
        "Network connectivity issues during authentication",
      ]
    } else if (isCodeError) {
      return [
        "The login link was malformed or corrupted",
        "The link was accessed without proper parameters",
        "There was an issue with the email delivery system",
        "The link might have been modified or truncated",
      ]
    } else {
      return [
        "The login link has expired (links expire after 1 hour)",
        "The link has already been used",
        "Browser data was cleared during login",
        "Multiple login attempts were made simultaneously",
        "Browser cookies are disabled",
      ]
    }
  }

  const getHowToFix = () => {
    if (isCrossBrowserError) {
      return [
        'Go back to the original browser window where you clicked "Login"',
        "Or request a new login link from this browser",
        "Use Google login for cross-browser authentication",
        "Avoid using incognito mode for login links",
      ]
    } else if (isSessionError) {
      return [
        "Try clearing your browser data and retry authentication",
        "Check your internet connection and try again",
        "Enable cookies in your browser settings",
        "Try using a different browser or incognito mode",
      ]
    } else if (isCodeError) {
      return [
        "Request a new login link from the home page",
        "Make sure you're clicking the complete link from your email",
        "Check your email for the most recent login link",
        "Try copying and pasting the full URL if clicking doesn't work",
      ]
    } else {
      return [
        "Clear your browser data and request a new login link",
        "Make sure cookies are enabled in your browser",
        "Try using Google login as an alternative",
        "Use a fresh browser session or incognito mode",
      ]
    }
  }

  return (
    <>
      <div className="min-h-screen overflow-y-auto pt-16">
        <div className="flex flex-col items-center justify-center min-h-screen p-4">
          <div className="max-w-md text-center space-y-4">
            <h1 className="text-2xl font-bold text-red-600">❌ Authentication Error</h1>
            <p className="text-muted-foreground text-sm">
              {isCrossBrowserError
                ? "This login link was opened in a different browser session. For security reasons, magic links only work in the same browser session."
                : errorMessage}
            </p>
            {/* Details */}
            <details className="text-xs text-muted-foreground mt-4">
              <summary className="cursor-pointer">Technical Details</summary>
              <div className="mt-2 font-mono bg-muted p-2 rounded text-left">
                <p>Error Type: {isCrossBrowserError ? "Cross-browser PKCE Error" : "Authentication Error"}</p>
                <p>Error Message: {errorMessage}</p>
                {code && <p>Auth Code: {code.substring(0, 20)}...</p>}
                <p>Redirect URL: {next}</p>
                <p>Timestamp: {new Date().toISOString()}</p>
              </div>
            </details>

            {/* Why this happens */}
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <h3 className="font-semibold text-sm text-amber-800 dark:text-amber-200 mb-2">🔒 Why this happens:</h3>
              <ul className="text-xs text-left space-y-1  text-amber-800 dark:text-amber-200">
                {getWhyThisHappens().map((reason, index) => (
                  <li key={index}>• {reason}</li>
                ))}
              </ul>
            </div>

            {/* How to fix this */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h3 className="font-semibold text-sm text-blue-800 dark:text-blue-200 mb-2">💡 How to fix this:</h3>
              <ul className="text-xs text-blue-700 dark:text-blue-300 text-left space-y-1">
                {getHowToFix().map((solution, index) => (
                  <li key={index}>• {solution}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <Button onClick={() => router.push("/")} className="w-full">
                Go Home & Try Again
              </Button>
               <Button onClick={handleClearDataAndRetry} variant="outline" className="w-full bg-transparent">
                🗑️ Clear Data & Retry Authentication
              </Button>
            </div>
          </div>
        </div>
      </div>

      <LoginModal open={loginModalOpen} onOpenChange={setLoginModalOpen} />
    </>
  )
}
