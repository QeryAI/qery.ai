import { createClient } from "@/lib/supabase/server"

export async function checkIfUserExists(email: string): Promise<boolean> {
  const supabase = await createClient()

  const { data, error } = await supabase.from("profiles").select("id").eq("email", email).single()

  return !error && !!data
}

export async function handleNewUserWelcome(userId: string, email: string) {
  const supabase = await createClient()

  // Update profile to mark welcome email as sent (by Supabase)
  await supabase.from("profiles").upsert({
    id: userId,
    email: email,
    welcome_email_sent: true,
    created_at: new Date().toISOString(),
  })

  console.log(`✅ New user welcomed: ${email}`)
}

export async function handleAuthStateChange(event: string, userId: string, email: string) {
  console.log(`Auth event: ${event} for user: ${email}`)

  if (event === "SIGNED_IN") {
    // Check if this is a first-time signup
    const isNewUser = await checkIfNewUser(userId)

    if (isNewUser) {
      console.log("🎉 New user detected!")
      await handleNewUserWelcome(userId, email)
    } else {
      console.log("👋 Welcome back!")
    }
  }
}

async function checkIfNewUser(userId: string): Promise<boolean> {
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from("profiles")
    .select("created_at, welcome_email_sent")
    .eq("id", userId)
    .single()

  if (!profile) return true // No profile = new user

  // Check if profile was created recently (within last 5 minutes)
  const createdAt = new Date(profile.created_at)
  const now = new Date()
  const diffMinutes = (now.getTime() - createdAt.getTime()) / (1000 * 60)

  return diffMinutes < 5 && !profile.welcome_email_sent
}
