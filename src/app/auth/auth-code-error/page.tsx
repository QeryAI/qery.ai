"use client"
import { Button } from "@/components/ui/button"
import { useSearchParams } from "next/navigation"
import { useAuth } from "@/components/auth/auth-provider"
import { useState, useEffect } from "react"
import { LoginModal } from "@/components/auth/login-modal"
import { Suspense } from "react"


function AuthCodeErrorContent() {
  const { clearAuthState } = useAuth()
  const searchParams = useSearchParams()
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [description, setDescription] = useState<string | null>(null)
  
    useEffect(() => {
        if (searchParams) {
          setError(searchParams.get("error"))
          setDescription(searchParams.get("description"))
        }
      }, [searchParams])
  
  const getErrorMessage = (errorCode?: string | null) => {
    switch (errorCode) {
      case "pkce_error":
        return "Authentication security check failed. This usually happens when the login process is interrupted."
      case "code_challenge":
        return "Security verification failed. Please try logging in again."
      case "no_code":
        return "No authentication code was provided."
      case "no_session":
        return "Failed to establish a session."
      case "exchange_error":
        return "Failed to complete the authentication process."
      case "unexpected_error":
        return "An unexpected error occurred during authentication."
      default:
        return "There was an error processing your authentication request."
    }
  }

  const getWhyThisHappens = (errorCode?: string | null) => {
    switch (errorCode) {
      case "pkce_error":
        return [
          "The authentication flow was interrupted or corrupted",
          "Browser data was cleared during the login process",
          "Multiple login attempts were made simultaneously",
          "This is a security feature to prevent authentication attacks",
        ]
      case "code_challenge":
        return [
          "The security verification code doesn't match",
          "The login session was compromised or expired",
          "Browser security settings blocked the authentication",
          "Network issues occurred during the verification process",
        ]
      case "no_code":
        return [
          "The login link was accessed without proper parameters",
          "The email link was malformed or corrupted",
          "The authentication URL was manually modified",
          "There was an issue with the email delivery system",
        ]
      case "no_session":
        return [
          "The authentication server couldn't create a session",
          "Browser cookies are disabled or blocked",
          "There might be a temporary server issue",
          "Network connectivity problems during authentication",
        ]
      case "exchange_error":
        return [
          "The authentication code couldn't be processed",
          "The login link has expired (links expire after 1 hour)",
          "The authentication code has already been used",
          "Server-side authentication processing failed",
        ]
      case "unexpected_error":
        return [
          "An unknown error occurred during authentication",
          "There might be a temporary system issue",
          "Browser compatibility issues with the authentication system",
          "Network or connectivity problems",
        ]
      default:
        return [
          "The login link has expired (links expire after 1 hour)",
          "The link has already been used",
          "Browser data was cleared during login",
          "Multiple login attempts were made simultaneously",
          "Browser cookies are disabled",
        ]
    }
  }

  const getHowToFix = (errorCode?: string | null) => {
    switch (errorCode) {
      case "pkce_error":
        return [
          "Clear your browser data and request a new login link",
          "Avoid opening multiple login links simultaneously",
          "Make sure cookies are enabled in your browser",
          "Try using Google login as an alternative",
        ]
      case "code_challenge":
        return [
          "Request a fresh login link from the home page",
          "Clear your browser cache and cookies",
          "Try using a different browser or incognito mode",
          "Use Google login for more reliable authentication",
        ]
      case "no_code":
        return [
          "Request a new login link from the home page",
          "Make sure you're clicking the complete link from your email",
          "Check your email for the most recent login link",
          "Try copying and pasting the full URL if clicking doesn't work",
        ]
      case "no_session":
        return [
          "Enable cookies in your browser settings",
          "Try clearing your browser data and retry authentication",
          "Check your internet connection and try again",
          "Try using a different browser or incognito mode",
        ]
      case "exchange_error":
        return [
          "Request a new login link (the current one may have expired)",
          "Make sure you haven't used this link before",
          "Clear your browser data and try again",
          "Use Google login for immediate access",
        ]
      case "unexpected_error":
        return [
          "Try refreshing the page and attempting again",
          "Clear your browser data and request a new login link",
          "Try using a different browser or incognito mode",
          "Use Google login as an alternative authentication method",
        ]
      default:
        return [
          "Clear your browser data and request a new login link",
          "Make sure cookies are enabled in your browser",
          "Try using Google login as an alternative",
          "Use a fresh browser session or incognito mode",
        ]
    }
  }

  const handleTryAgain = async () => {
    // Clear auth state before redirecting
    await clearAuthState()
    window.location.href = "/"
  }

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

  return (
    <>
      <div className="min-h-screen overflow-y-auto pt-16">
        <div className="flex flex-col items-center justify-center min-h-screen p-4">
          <div className="max-w-md text-center space-y-4">
            <h1 className="text-2xl font-bold text-red-600">❌ Authentication Error</h1>
            <p className="text-muted-foreground text-sm">{getErrorMessage(error)}</p>

            {/* Details */}
            <details className="text-xs text-muted-foreground mt-4">
              <summary className="cursor-pointer">Technical Details</summary>
              <div className="mt-2 font-mono bg-muted p-2 rounded text-left">
                <p>Error Type: {error || "Unknown Error"}</p>
                <p>Error Message: {getErrorMessage(error)}</p>
                {description && <p>Description: {description}</p>}
                <p>Timestamp: {new Date().toISOString()}</p>
                <p>
                  User Agent:{" "}
                  {typeof window !== "undefined" ? window.navigator.userAgent.substring(0, 50) + "..." : "N/A"}
                </p>
              </div>
            </details>
            {/* Why this happens */}
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <h3 className="font-semibold text-sm text-amber-800 dark:text-amber-200 mb-2">🔒 Why this happens:</h3>
              <ul className="text-left space-y-1 text-xs text-amber-800 dark:text-amber-200">
                {getWhyThisHappens(error).map((reason, index) => (
                  <li key={index}>• {reason}</li>
                ))}
              </ul>
            </div>

            {/* How to fix this */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h3 className="font-semibold text-sm text-blue-800 dark:text-blue-200 mb-2">💡 How to fix this:</h3>
              <ul className="text-xs text-blue-700 dark:text-blue-300 text-left space-y-1">
                {getHowToFix(error).map((solution, index) => (
                  <li key={index}>• {solution}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <Button onClick={handleTryAgain} className="w-full">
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


export default function AuthCodeError() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      }
    >
      <AuthCodeErrorContent />
    </Suspense>
  )
}
