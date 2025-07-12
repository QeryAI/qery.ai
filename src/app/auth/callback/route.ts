import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const error = searchParams.get("error")
  const error_description = searchParams.get("error_description")
  const next = searchParams.get("next") ?? "/search"

  console.log("🔗 Auth callback triggered:", {
    hasCode: !!code,
    error,
    error_description,
    origin,
    next,
  })

  // Handle OAuth errors
  if (error) {
    console.error("❌ OAuth error:", error, error_description)
    return NextResponse.redirect(
      `${origin}/auth/auth-code-error?error=${encodeURIComponent(error)}&description=${encodeURIComponent(error_description || "")}`,
    )
  }

  if (code) {
    const cookieStore = cookies()

    // Create server client with proper cookie handling
    const supabase = createClient()

    try {
      console.log("🔄 Exchanging code for session...")

      const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

      if (exchangeError) {
        console.error("❌ Auth callback error:", exchangeError.message)
        return NextResponse.redirect(
          `${origin}/auth/auth-code-error?error=exchange_error&description=${encodeURIComponent(exchangeError.message)}`,
        )
      }

      if (data.session && data.user) {
        console.log("✅ Session established for user:", data.user.email)

        // Create response and manually set auth cookies
        const response = NextResponse.redirect(`${origin}${next}`)

        // Set session cookies manually to ensure they persist
        const maxAge = 60 * 60 * 24 * 7 // 7 days

        // Set the access token cookie
        response.cookies.set("sb-access-token", data.session.access_token, {
          maxAge,
          httpOnly: false, // Allow client-side access
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        })

        // Set the refresh token cookie
        response.cookies.set("sb-refresh-token", data.session.refresh_token, {
          maxAge,
          httpOnly: false, // Allow client-side access
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        })

        // Add cache control headers
        response.headers.set("Cache-Control", "no-cache, no-store, max-age=0, must-revalidate")
        response.headers.set("Pragma", "no-cache")
        response.headers.set("Expires", "0")

        // Add a flag to indicate successful auth
        response.cookies.set("auth-success", "true", {
          maxAge: 60, // Short lived flag
          httpOnly: false,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        })

        return response
      } else {
        console.error("❌ No session or user data received")
        return NextResponse.redirect(`${origin}/auth/auth-code-error?error=no_session`)
      }
    } catch (error) {
      console.error("❌ Unexpected error in auth callback:", error)
      return NextResponse.redirect(
        `${origin}/auth/auth-code-error?error=unexpected_error&description=${encodeURIComponent(error.message)}`,
      )
    }
  }

  console.error("❌ No auth code provided")
  return NextResponse.redirect(`${origin}/auth/auth-code-error?error=no_code`)
}
