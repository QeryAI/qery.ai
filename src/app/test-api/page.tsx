"use client"

import { Button } from "@/components/ui/button"
import { useState } from "react"

export default function TestApiPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [response, setResponse] = useState("")

  const testApiCall = async () => {
    console.log("🧪 Testing API call manually")
    setIsLoading(true)
    setResponse("")

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: "What is artificial intelligence?" }],
          webSearch: false,
          model: "gpt-4o",
        }),
      })

      console.log("🧪 Test API response status:", response.status)
      console.log("🧪 Test API response headers:", Object.fromEntries(response.headers.entries()))

      if (response.ok) {
        const reader = response.body?.getReader()
        if (reader) {
          console.log("🧪 Reading stream...")
          let fullResponse = ""
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            const chunk = new TextDecoder().decode(value)
            console.log("🧪 Stream chunk:", chunk)
            fullResponse += chunk
            setResponse(fullResponse)
          }
        }
      } else {
        const errorText = await response.text()
        console.error("🧪 Test API error:", errorText)
        setResponse(`Error: ${errorText}`)
      }
    } catch (error) {
      console.error("🧪 Test API call failed:", error)
      const errorMessage =
        error instanceof Error ? error.message : String(error)
      setResponse(`Error: ${errorMessage}`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-8 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6">API Test Page</h1>

      <Button onClick={testApiCall} disabled={isLoading} className="mb-6">
        {isLoading ? "Testing..." : "Test API Call"}
      </Button>

      {response && (
        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Response:</h2>
          <pre className="whitespace-pre-wrap text-sm">{response}</pre>
        </div>
      )}
    </div>
  )
}
