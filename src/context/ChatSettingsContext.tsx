"use client"
import { createContext, useContext, useState, type ReactNode } from "react"

type ChatSettingsContextType = {
  selectedModel: string
  webSearchEnabled: boolean
  setSelectedModel: (model: string) => void
  setWebSearchEnabled: (enabled: boolean) => void
  setSettings: (model: string, webSearch: boolean) => void
}

const ChatSettingsContext = createContext<ChatSettingsContextType | undefined>(undefined)

export function ChatSettingsProvider({ children }: { children: ReactNode }) {
  const [selectedModel, setSelectedModel] = useState("gpt-4o")
  const [webSearchEnabled, setWebSearchEnabled] = useState(false)

  const setSettings = (model: string, webSearch: boolean) => {
    setSelectedModel(model)
    setWebSearchEnabled(webSearch)
  }

  return (
    <ChatSettingsContext.Provider
      value={{
        selectedModel,
        webSearchEnabled,
        setSelectedModel,
        setWebSearchEnabled,
        setSettings,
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
