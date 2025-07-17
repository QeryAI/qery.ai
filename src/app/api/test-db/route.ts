import { createClientForRequest } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    console.log("🧪 Testing database connection...")
    console.log("🧪 Request headers:", Object.fromEntries(request.headers.entries()))

    const supabase = createClientForRequest(request)

    // Test basic connection
    console.log("🔍 Supabase client type:", typeof supabase)
    console.log("🔍 Supabase from method:", typeof supabase.from)

    if (typeof supabase.from !== "function") {
      return Response.json({
        success: false,
        error: "Supabase client not properly initialized",
        details: "from method is not a function",
      })
    }

    // Test authentication with detailed logging
    console.log("🔐 Testing authentication...")
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    console.log("🔐 Auth test result:", {
      hasUser: !!user,
      userEmail: user?.email,
      userId: user?.id,
      authError: authError?.message,
    })

    // Also test getSession
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    console.log("🔐 Session test result:", {
      hasSession: !!session,
      sessionUser: session?.user?.email,
      sessionError: sessionError?.message,
    })

    // Test database query
    const { data: chats, error: dbError } = await supabase.from("chats").select("id").limit(1)

    console.log("🗄️ Database test result:", { chatsCount: chats?.length, dbError: dbError?.message })

    // Test profiles table access
    const { data: profiles, error: profileError } = await supabase.from("profiles").select("id").limit(1)

    console.log("👤 Profiles test result:", { profilesCount: profiles?.length, profileError: profileError?.message })

    return Response.json({
      success: true,
      results: {
        supabaseInitialized: typeof supabase.from === "function",
        authWorking: !authError,
        authError: authError?.message,
        hasUser: !!user,
        userEmail: user?.email,
        userId: user?.id,
        sessionWorking: !sessionError,
        sessionError: sessionError?.message,
        hasSession: !!session,
        sessionUserEmail: session?.user?.email,
        databaseWorking: !dbError,
        databaseError: dbError?.message,
        canQueryChats: !!chats,
        canQueryProfiles: !!profiles,
        profileError: profileError?.message,
        requestHeaders: {
          cookie: request.headers.get("cookie") ? "present" : "missing",
          authorization: request.headers.get("authorization") ? "present" : "missing",
          userAgent: request.headers.get("user-agent")?.substring(0, 50) + "...",
        },
      },
    })
  } catch (error: unknown) {
    console.error("❌ Database test error:", error)
    return Response.json({
      success: false,
      error: "Database test failed",
      details: error instanceof Error ? error.message : String(error),
    })
  }
}
