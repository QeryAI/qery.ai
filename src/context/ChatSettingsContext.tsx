"use client"
import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

type ChatSettingsContextType = {
  selectedModel: string
  webSearchEnabled: boolean
  setSelectedModel: (model: string) => void
  setWebSearchEnabled: (enabled: boolean) => void
  setSettings: (model: string, webSearch: boolean) => void
  resetToDefaults: () => void
}

const ChatSettingsContext = createContext<ChatSettingsContextType | undefined>(undefined)

export function ChatSettingsProvider({ children }: { children: ReactNode }) {
  const [selectedModel, setSelectedModelState] = useState("gpt-4o")
  const [webSearchEnabled, setWebSearchEnabledState] = useState(false)

  // Persist settings to localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("chatSettings")
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings)
        setSelectedModelState(parsed.model || "gpt-4o")
        setWebSearchEnabledState(parsed.webSearch || false)
      } catch (error) {
        console.error("Error parsing saved settings:", error)
      }
    }
  }, [])

  // Save to localStorage whenever settings change
  useEffect(() => {
    const settings = {
      model: selectedModel,
      webSearch: webSearchEnabled,
    }
    localStorage.setItem("chatSettings", JSON.stringify(settings))
    console.log("💾 Settings saved to localStorage:", settings)
  }, [selectedModel, webSearchEnabled])

  const setSelectedModel = (model: string) => {
    console.log("🔄 Setting model to:", model)
    setSelectedModelState(model)
  }

  const setWebSearchEnabled = (enabled: boolean) => {
    console.log("🔄 Setting web search to:", enabled)
    setWebSearchEnabledState(enabled)
  }

  const setSettings = (model: string, webSearch: boolean) => {
    console.log("🔄 Setting both model and web search:", { model, webSearch })
    setSelectedModelState(model)
    setWebSearchEnabledState(webSearch)
  }

  const resetToDefaults = () => {
    console.log("🔄 Resetting to defaults")
    setSelectedModelState("gpt-4o")
    setWebSearchEnabledState(false)
  }

  return (
    <ChatSettingsContext.Provider
      value={{
        selectedModel,
        webSearchEnabled,
        setSelectedModel,
        setWebSearchEnabled,
        setSettings,
        resetToDefaults,
      }}
    >
      {children}
    </ChatSettingsContext.Provider>
  )
}

export function useChatSettings() {
  const context = useContext(ChatSettingsContext)
  if (!context) {
    throw new Error("useChatSettings must be used within ChatSettingsProvider")
  }
  return context
}
