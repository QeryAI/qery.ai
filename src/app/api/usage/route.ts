import { createClientForRequest } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const month = searchParams.get("month") // Format: YYYY-MM
    const year = searchParams.get("year") // Format: YYYY

    const supabase = createClientForRequest(request)

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      console.error("❌ Authentication error:", authError)
      return Response.json({ error: "Authentication required" }, { status: 401 })
    }

    // Build date filter
    let dateFilter = ""
    if (month) {
      // Filter for specific month
      const [yearStr, monthStr] = month.split('-')
      const yearNum = parseInt(yearStr)
      const monthNum = parseInt(monthStr) - 1 // JS months are 0-based
      const startDate = `${month}-01`
      const endDate = new Date(yearNum, monthNum + 1, 1)
      const endDateStr = endDate.toISOString().split('T')[0]
      dateFilter = `AND created_at >= '${startDate}' AND created_at < '${endDateStr}'`
    } else if (year) {
      // Filter for specific year
      const yearNum = parseInt(year)
      const startDate = `${year}-01-01`
      const endDate = `${yearNum + 1}-01-01`
      dateFilter = `AND created_at >= '${startDate}' AND created_at < '${endDate}'`
    }

    // Get monthly summary
    const { data: monthlyData, error: monthlyError } = await supabase
      .rpc('get_usage_summary', {
        user_id: user.id,
        month_filter: month,
        year_filter: year
      })

    if (monthlyError) {
      console.error("❌ Error getting monthly summary:", monthlyError)
      // Fallback to direct query if RPC doesn't exist
      const { data: fallbackData, error: fallbackError } = await supabase
        .from("messages")
        .select(`
          total_cost,
          input_tokens,
          output_tokens,
          created_at,
          role
        `)
        .eq("role", "assistant")
        .not("total_cost", "is", null)
        .order("created_at", { ascending: false })

      if (fallbackError) {
        console.error("❌ Error in fallback query:", fallbackError)
        return Response.json({ error: "Failed to fetch usage data" }, { status: 500 })
      }

      // Calculate summary from fallback data
      const totalCost = fallbackData?.reduce((sum: number, msg: any) => sum + (msg.total_cost || 0), 0) || 0
      const totalRequests = fallbackData?.length || 0
      const totalTokens = fallbackData?.reduce((sum: number, msg: any) => sum + (msg.input_tokens || 0) + (msg.output_tokens || 0), 0) || 0

      // Get daily usage for current month
      const currentMonth = month || new Date().toISOString().slice(0, 7)
      const { data: dailyData, error: dailyError } = await supabase
        .from("messages")
        .select(`
          total_cost,
          created_at
        `)
        .eq("role", "assistant")
        .not("total_cost", "is", null)
        .gte("created_at", `${currentMonth}-01`)
        .lt("created_at", `${currentMonth}-01`.replace(/-\d{2}-01$/, (m) => {
          const date = new Date(m)
          date.setMonth(date.getMonth() + 1)
          return date.toISOString().slice(0, 10)
        }))
        .order("created_at", { ascending: true })

      if (dailyError) {
        console.error("❌ Error getting daily data:", dailyError)
      }

      // Aggregate daily data
      const dailyUsage = dailyData?.reduce((acc: Record<string, number>, msg: any) => {
        const date = msg.created_at.split('T')[0]
        acc[date] = (acc[date] || 0) + (msg.total_cost || 0)
        return acc
      }, {}) || {}

      return Response.json({
        summary: {
          totalCost,
          totalRequests,
          totalTokens,
        },
        dailyUsage,
        month: currentMonth,
      })
    }

    return Response.json(monthlyData)
  } catch (error) {
    console.error("❌ Error in usage API:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}