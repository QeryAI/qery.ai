"use client"

import type React from "react"
import { useState, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import TextareaAutosize from "react-textarea-autosize"
import { SendHorizonal, Paperclip, Globe, ChevronsUpDown, Search } from "lucide-react"
import { v4 as uuidv4 } from "uuid"
import { useInitialQuery } from "@/context/InitialQueryContext"
import { useChatSettings } from "@/context/ChatSettingsContext"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useAuth } from "@/components/auth/auth-provider"
import { LoginModal } from "@/components/auth/login-modal"
import { getProviderLogo } from "@/components/model-logos"

const models = [
  // xAI Models
  {
    label: "Grok 3",
    value: "grok-3",
    provider: "xAI",
    providerLogo: true,
    modelLogo: false,
  },
  {
    label: "Grok 2",
    value: "grok-2",
    provider: "xAI",
    providerLogo: true,
    modelLogo: false,
  },

  // OpenAI Models
  {
    label: "GPT-4o",
    value: "gpt-4o",
    provider: "OpenAI",
    providerLogo: true,
    modelLogo: true,
  },
  {
    label: "GPT-4o Mini",
    value: "gpt-4o-mini",
    provider: "OpenAI",
    providerLogo: true,
    modelLogo: false,
  },
  {
    label: "GPT-4 Turbo",
    value: "gpt-4-turbo",
    provider: "OpenAI",
    providerLogo: true,
    modelLogo: false,
  },
  {
    label: "GPT-3.5 Turbo",
    value: "gpt-3.5-turbo",
    provider: "OpenAI",
    providerLogo: true,
    modelLogo: false,
  },

  // Anthropic Models
  {
    label: "Claude 3.5 Sonnet",
    value: "claude-3-5-sonnet-20241022",
    provider: "Anthropic",
    providerLogo: true,
    modelLogo: true,
  },
  {
    label: "Claude 3.5 Haiku",
    value: "claude-3-5-haiku-20241022",
    provider: "Anthropic",
    providerLogo: true,
    modelLogo: false,
  },
  {
    label: "Claude 3 Opus",
    value: "claude-3-opus-20240229",
    provider: "Anthropic",
    providerLogo: true,
    modelLogo: false,
  },

  // Mistral Models
  {
    label: "Mistral Large",
    value: "mistral-large-latest",
    provider: "Mistral",
    providerLogo: true,
    modelLogo: false,
  },
  {
    label: "Mistral Small",
    value: "mistral-small-latest",
    provider: "Mistral",
    providerLogo: true,
    modelLogo: false,
  },

  // DeepSeek Models
  {
    label: "DeepSeek Chat",
    value: "deepseek-chat",
    provider: "DeepSeek",
    providerLogo: true,
    modelLogo: false,
  },
  {
    label: "DeepSeek Coder",
    value: "deepseek-coder",
    provider: "DeepSeek",
    providerLogo: true,
    modelLogo: false,
  },
]

interface SearchInputProps {
  mode: "search" | "chat"
  // For search mode
  onSearchSubmit?: (query: string, options: { webSearch: boolean; model: string }) => void
  // For chat mode
  input?: string
  handleInputChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  handleSubmit?: (e: React.FormEvent, options?: any) => void
  isLoading?: boolean
  // Common props
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function SearchInput({
  mode,
  onSearchSubmit,
  input: externalInput,
  handleInputChange: externalHandleInputChange,
  handleSubmit: externalHandleSubmit,
  isLoading = false,
  placeholder,
  disabled = false,
  className = "",
}: SearchInputProps) {
  const { user } = useAuth()
  const router = useRouter()
  const { setInitialQuery } = useInitialQuery()
  const { selectedModel, webSearchEnabled, setSettings } = useChatSettings()

  // Internal state for search mode
  const [internalInput, setInternalInput] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Common state
  const [isTextareaFocused, setIsTextareaFocused] = useState(false)
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [modelSearchQuery, setModelSearchQuery] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Determine which input and handler to use
  const input = mode === "chat" ? externalInput : internalInput
  const handleInputChange =
    mode === "chat"
      ? externalHandleInputChange
      : (e: React.ChangeEvent<HTMLTextAreaElement>) => setInternalInput(e.target.value)

  // Filter models based on search query
  const filteredModels = useMemo(() => {
    if (!modelSearchQuery.trim()) return models

    const query = modelSearchQuery.toLowerCase()
    return models.filter(
      (model) =>
        model.label.toLowerCase().includes(query) ||
        model.provider.toLowerCase().includes(query) ||
        model.value.toLowerCase().includes(query),
    )
  }, [modelSearchQuery])

  // Group filtered models by provider
  const groupedModels = useMemo(() => {
    return filteredModels.reduce(
      (acc, model) => {
        if (!acc[model.provider]) {
          acc[model.provider] = []
        }
        acc[model.provider].push(model)
        return acc
      },
      {} as Record<string, typeof models>,
    )
  }, [filteredModels])

  // Get current model info
  const currentModel = models.find((m) => m.value === selectedModel)

  // Handle settings change with better logging
  const handleModelChange = (newModel: string) => {
    console.log("🔄 Model changed from", selectedModel, "to:", newModel)
    setSettings(newModel, webSearchEnabled)

    // Force a small delay to ensure state is updated
    setTimeout(() => {
      console.log("✅ Model change confirmed:", {
        old: selectedModel,
        new: newModel,
        current: selectedModel === newModel ? "✅ Updated" : "❌ Not updated",
      })
    }, 100)
  }

  const handleWebSearchToggle = () => {
    const newWebSearch = !webSearchEnabled
    console.log("🔄 Web search toggled from", webSearchEnabled, "to:", newWebSearch)
    setSettings(selectedModel, newWebSearch)

    // Force a small delay to ensure state is updated
    setTimeout(() => {
      console.log("✅ Web search toggle confirmed:", {
        old: !newWebSearch,
        new: newWebSearch,
        current: webSearchEnabled === newWebSearch ? "✅ Updated" : "❌ Not updated",
      })
    }, 100)
  }

  const handleFileUpload = () => {
    if (!user) {
      setLoginModalOpen(true)
      return
    }
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      console.log("📁 Files selected:", files)
    }
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      setLoginModalOpen(true)
      return
    }

    if (!input?.trim() || isLoading || isSubmitting) {
      return
    }

    const options = {
      webSearch: webSearchEnabled,
      model: selectedModel,
    }

    // Log settings when user submits message
    console.log("📤 User message submitted with settings:", {
      model: selectedModel,
      webSearch: webSearchEnabled,
      message: input.trim().substring(0, 100) + "...",
    })

    if (mode === "search") {
      // Handle search mode submission
      if (onSearchSubmit) {
        onSearchSubmit(input.trim(), options)
      } else {
        // Default search behavior
        setIsSubmitting(true)
        try {
          const searchId = uuidv4()
          setInitialQuery(input.trim())
          setInternalInput("")
          router.push(`/q/${searchId}`)
        } catch (error) {
          console.error("Error:", error)
          setIsSubmitting(false)
        }
      }
    } else {
      // Handle chat mode submission
      if (externalHandleSubmit) {
        externalHandleSubmit(e, {
          data: {
            webSearch: webSearchEnabled,
            model: selectedModel,
          },
        })
      }
    }
  }

  const getPlaceholder = () => {
    if (placeholder) return placeholder
    if (mode === "search") {
      return user ? "Start typing here..." : "Please log in to search..."
    }
    return "Ask a follow-up question..."
  }

  const isInputDisabled = disabled || isLoading || isSubmitting || (mode === "search" && !user)
  const isSubmitDisabled = isInputDisabled || !input?.trim()

  return (
    <>
      {/* Loading overlay for search mode */}
      {mode === "search" && isSubmitting && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}

      <form onSubmit={handleFormSubmit} className={`w-full max-w-2xl mx-auto relative ${className}`}>
        <div
          className={`w-full flex flex-col rounded-3xl bg-secondary/40 dark:bg-secondary/30 p-2 flex flex-col gap-1 border transition-all duration-200 ${
            isTextareaFocused ? "border-[hsl(var(--border-focus))]" : "border-neutral-200 dark:border-neutral-800"
          }`}
        >
          <TextareaAutosize
            placeholder={getPlaceholder()}
            className="w-full p-2 rounded resize-none bg-transparent text-sm text-base text-foreground placeholder:text-muted-foreground border-none focus:outline-none"
            style={{ width: "100%" }}
            value={input || ""}
            onChange={handleInputChange}
            disabled={isInputDisabled}
            autoFocus={mode === "search" && !!user}
            minRows={mode === "search" ? 2 : 1}
            maxRows={10}
            onFocus={() => setIsTextareaFocused(true)}
            onBlur={() => setIsTextareaFocused(false)}
          />

          {/* Control Bar */}
          <div className="flex flex-row items-center gap-1 justify-between flex-wrap pt-2">
            <div className="flex items-center gap-1 px-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="text-sm font-normal border-none flex items-center rounded-xl pl-2 pr-1 h-8"
                    disabled={isInputDisabled}
                  >
                    {currentModel?.providerLogo && (
                      <span className="mr-2">{getProviderLogo(currentModel.provider)}</span>
                    )}
                    {currentModel?.label}
                    <ChevronsUpDown className="ml-1 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="min-w-[250px] max-h-[400px] overflow-y-auto">
                  {/* Search input */}
                  <div className="p-2 border-none">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search models..."
                        value={modelSearchQuery}
                        onChange={(e) => setModelSearchQuery(e.target.value)}
                        className="pl-8 h-8 text-sm rounded-lg "
                      />
                    </div>
                  </div>

                  {/* Models list */}
                  <div className="max-h-[300px] overflow-y-auto">
                    {Object.keys(groupedModels).length === 0 ? (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        No models found matching "{modelSearchQuery}"
                      </div>
                    ) : (
                      Object.entries(groupedModels).map(([provider, providerModels]) => (
                        <div key={provider}>
                          <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground flex items-center gap-2">
                            {getProviderLogo(provider)}
                            {provider}
                          </div>
                          {providerModels.map((model) => (
                            <DropdownMenuItem
                              key={model.value}
                              onClick={() => {
                                handleModelChange(model.value)
                                setModelSearchQuery("")
                              }}
                              className="pl-8 flex items-center gap-2"
                            >
                              <span className={selectedModel === model.value ? "font-medium" : ""}>{model.label}</span>
                            </DropdownMenuItem>
                          ))}
                        </div>
                      ))
                    )}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      onClick={handleWebSearchToggle}
                      disabled={isInputDisabled}
                      className={`rounded-xl h-8 w-8 transition-colors
                        ${
                          webSearchEnabled
                            ? "bg-blue-100 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400 hover:text-neutral-400 dark:hover:text-neutral-400"
                            : "text-muted-foreground hover:text-blue-500 dark:hover:text-blue-400"
                        }
                      `}
                    >
                      <Globe className="h-4 w-4 p-0 transition-colors" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    className="px-3 py-2 text-xs font-small bg-zinc-800/80 dark:bg-zinc-700/80 text-zinc-200 rounded-lg shadow-lg border-none"
                  >
                    {webSearchEnabled ? "Disable Web Search" : "Enable Web Search"}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <div className="flex items-center gap-1">
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={handleFileUpload}
                disabled={isInputDisabled}
                className="rounded-xl h-8 w-8"
              >
                <Paperclip className="h-4 w-4 p-0" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                type="submit"
                disabled={isSubmitDisabled}
                className="rounded-2xl bg-zinc-300 hover:bg-zinc-200 dark:bg-zinc-600 dark:hover:bg-zinc-500"
              >
                <SendHorizonal className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </form>

      <LoginModal open={loginModalOpen} onOpenChange={setLoginModalOpen} />
    </>
  )
}

// Export function to get model info by value
export function getModelInfo(modelValue: string) {
  return models.find((model) => model.value === modelValue)
}
