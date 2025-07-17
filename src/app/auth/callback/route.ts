import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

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
    userAgent: request.headers.get("user-agent"),
  })

  // Handle OAuth errors
  if (error) {
    console.error("❌ OAuth error:", error, error_description)
    return NextResponse.redirect(
      `${origin}/auth/auth-code-error?error=${encodeURIComponent(error)}&description=${encodeURIComponent(error_description || "")}`,
    )
  }

  if (!code) {
    console.error("❌ No auth code provided")
    return NextResponse.redirect(`${origin}/auth/auth-code-error?error=no_code`)
  }

  try {
    console.log("🔄 Creating Supabase client for auth callback...")
    const supabase = await createClient()

    console.log("🔄 Exchanging code for session...")
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (exchangeError) {
      console.error("❌ Auth callback error:", {
        message: exchangeError.message,
        name: exchangeError.name,
        status: exchangeError.status,
      })

      // Handle specific PKCE errors - these are expected when opening links in different windows
      if (
        exchangeError.message.includes("invalid request") ||
        exchangeError.message.includes("code verifier") ||
        exchangeError.message.includes("code challenge") ||
        exchangeError.message.includes("both auth code and refresh token are required")
      ) {
        console.log("🔄 PKCE error detected - redirecting to magic link handler...")
        return NextResponse.redirect(
          `${origin}/auth/magic-link-handler?code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`,
        )
      }

      return NextResponse.redirect(
        `${origin}/auth/auth-code-error?error=exchange_error&description=${encodeURIComponent(exchangeError.message)}`,
      )
    }

    if (!data.session || !data.user) {
      console.error("❌ No session or user data received after exchange")
      return NextResponse.redirect(`${origin}/auth/auth-code-error?error=no_session`)
    }

    console.log("✅ Session established for user:", data.user.email)

    // Create response with proper session handling
    const response = NextResponse.redirect(`${origin}${next}`)

    // Set session cookies for cross-window compatibility
    const maxAge = 60 * 60 * 24 * 7 // 7 days

    // Set access token cookie
    response.cookies.set("sb-access-token", data.session.access_token, {
      maxAge,
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    })

    // Set refresh token cookie
    response.cookies.set("sb-refresh-token", data.session.refresh_token, {
      maxAge,
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    })

    // Add cache control headers to prevent caching
    response.headers.set("Cache-Control", "no-cache, no-store, max-age=0, must-revalidate")
    response.headers.set("Pragma", "no-cache")
    response.headers.set("Expires", "0")

    // Set success flag for cross-tab sync
    response.cookies.set("auth-success", "true", {
      maxAge: 60, // 1 minute
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    })

    console.log("✅ Auth callback successful, redirecting to:", `${origin}${next}`)
    return response
  } catch (error: unknown) {
    console.error("❌ Unexpected error in auth callback:", error)

    // Type-safe error message extraction
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"

    return NextResponse.redirect(
      `${origin}/auth/auth-code-error?error=unexpected_error&description=${encodeURIComponent(errorMessage)}`,
    )
  }
}
