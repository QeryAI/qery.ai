"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "./auth-provider"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface LoginModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function LoginModal({ open, onOpenChange }: LoginModalProps) {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const { signInWithEmail, signInWithGoogle } = useAuth()

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    const { error } = await signInWithEmail(email)

    if (error) {
      console.error("Error sending magic link:", error)
      alert("Error sending login link. Please try again.")
    } else {
      setEmailSent(true)
    }
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    const { error } = await signInWithGoogle()

    if (error) {
      console.error("Error with Google login:", error)
      alert("Error with Google login. Please try again.")
      setGoogleLoading(false)
    }
    // Don't set loading to false here - the redirect will handle it
  }

  const handleClose = () => {
    setEmail("")
    setEmailSent(false)
    setLoading(false)
    setGoogleLoading(false)
    onOpenChange(false)
  }

  const isIncognito = () => {
    // Detect if user is in incognito/private mode
    return new Promise((resolve) => {
      if ("storage" in navigator && "estimate" in navigator.storage) {
        navigator.storage.estimate().then((estimate) => {
          resolve(estimate.quota && estimate.quota < 120000000) // Incognito typically has lower quota
        })
      } else {
        resolve(false)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">Login to QeryAI</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Email Login Section */}
          <div className="space-y-4">
            {!emailSent ? (
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                />
                <Button type="submit" className="w-full" disabled={loading || !email.trim()}>
                  {loading ? "Sending..." : "Send Login Link"}
                </Button>
              </form>
            ) : (
              <div className="text-center space-y-3">
                <p className="text-sm text-muted-foreground">✅ Email with your login link sent successfully!</p>

                {/* Security Notice */}
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                  <div className="flex items-start space-x-2">
                    <div className="text-xs text-amber-800 dark:text-amber-200">
                      <p className="font-semibold mb-1">🔒 For your security:</p>
                      <p>
                        You cannot login with this link on a different browser session.
                      </p>
                      <p className="text-xs text-muted-foreground text-amber-800 dark:text-amber-200">The link will expire in 1 hour.</p>

                    </div>
                  </div>
                </div>

                {/* Instructions */}
                {/* <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                  <p className="text-xs text-blue-800 dark:text-blue-200">
                    <strong>💡 How to login:</strong>
                  </p>
                  <ul className="text-xs text-blue-700 dark:text-blue-300 mt-1 space-y-1 text-left">
                    <li>• Keep this tab open</li>
                    <li>• Click the email link in the same browser</li>
                    <li>• You'll be automatically logged in</li>
                  </ul>
                </div> */}


                <div className="space-y-2">
                  <Button variant="outline" onClick={() => setEmailSent(false)} className="text-sm w-full">
                    Try different email
                  </Button>
                  {/* <Button
                    variant="ghost"
                    onClick={() => {
                      // Copy current URL to clipboard for easy sharing
                      navigator.clipboard.writeText(window.location.href)
                      alert(
                        "Current page URL copied! You can paste this in your regular browser to login there instead.",
                      )
                    }}
                    className="text-xs w-full"
                  >
                    📋 Copy page URL (for regular browser)
                  </Button> */}
                </div>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or</span>
            </div>
          </div>

          {/* Google Login Section */}
          <div>
            <Button
              variant="outline"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full bg-transparent"
            >
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {googleLoading ? "Signing in..." : "Login with Google"}
            </Button>
            {/* <p className="text-xs text-muted-foreground mt-2 text-center">Google login works across browsers 🌐</p> */}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
