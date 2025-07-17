"use client"

import type React from "react"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/auth-provider"
import { useState as useReactState, useRef } from "react"
import { Button } from "@/components/ui/button"
import TextareaAutosize from "react-textarea-autosize"
import { SendHorizonal, Paperclip, Globe, ChevronsUpDown } from "lucide-react"
import { v4 as uuidv4 } from "uuid"
import { useInitialQuery } from "@/context/InitialQueryContext"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

const models = [
  // xAI Models
  { label: "Grok 3", value: "grok-3", provider: "xAI" },
  { label: "Grok 2", value: "grok-2", provider: "xAI" },

  // OpenAI Models
  { label: "GPT-4o", value: "gpt-4o", provider: "OpenAI" },
  { label: "GPT-4o Mini", value: "gpt-4o-mini", provider: "OpenAI" },
  { label: "GPT-4 Turbo", value: "gpt-4-turbo", provider: "OpenAI" },
  { label: "GPT-3.5 Turbo", value: "gpt-3.5-turbo", provider: "OpenAI" },

  // Anthropic Models
  { label: "Claude 3.5 Sonnet", value: "claude-3-5-sonnet-20241022", provider: "Anthropic" },
  { label: "Claude 3.5 Haiku", value: "claude-3-5-haiku-20241022", provider: "Anthropic" },
  { label: "Claude 3 Opus", value: "claude-3-opus-20240229", provider: "Anthropic" },

  // Mistral Models
  { label: "Mistral Large", value: "mistral-large-latest", provider: "Mistral" },
  { label: "Mistral Small", value: "mistral-small-latest", provider: "Mistral" },

  // DeepSeek Models
  { label: "DeepSeek Chat", value: "deepseek-chat", provider: "DeepSeek" },
  { label: "DeepSeek Coder", value: "deepseek-coder", provider: "DeepSeek" },
]

export default function SearchPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { setInitialQuery } = useInitialQuery()
  const [isTextareaFocused, setIsTextareaFocused] = useReactState(false)
  const [query, setQuery] = useReactState("")
  const [isSubmitting, setIsSubmitting] = useReactState(false)
  const [isGlobeEnabled, setIsGlobeEnabled] = useReactState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedModel, setSelectedModel] = useReactState(models[2].value) // Default to GPT-4o

  // Debug auth state
  useEffect(() => {
    console.log("🔍 Search page auth state:", {
      hasUser: !!user,
      userEmail: user?.email,
      loading,
    })
  }, [user, loading])

  // Don't redirect immediately - let user see the page
  // Only show login prompt if they try to submit without being logged in

  const handleFileUpload = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      console.log("Files:", files)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || isSubmitting) return

    // Check if user is logged in before allowing search
    if (!user) {
      alert("Please log in to start searching")
      return
    }

    setIsSubmitting(true)
    try {
      const searchId = uuidv4()
      setInitialQuery(query.trim())
      setQuery("")
      router.push(`/q/${searchId}`)
    } catch (error) {
      console.error("Error:", error)
      setIsSubmitting(false) // Only reset on error, success will navigate away
    }
  }

  // Group models by provider for better organization
  const groupedModels = models.reduce(
    (acc, model) => {
      if (!acc[model.provider]) {
        acc[model.provider] = []
      }
      acc[model.provider].push(model)
      return acc
    },
    {} as Record<string, typeof models>,
  )

  // Show loading state with spinner
  if (loading) {
    return (
      <div className="flex flex-col flex-grow items-center justify-center p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
      </div>
    )
  }

  return (
    <>
      {isSubmitting && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}
      <div className="flex flex-col flex-grow items-center justify-center p-8 text-center">
        <h1 className="text-bold text-lg md:text-xl xl:text-2xl mb-4 md:whitespace-nowrap">
          {user ? `Welcome back, ${user.email?.split("@")[0]}!` : "Ask anything"}
        </h1>
        {/* {!user && <p className="text-sm text-muted-foreground mb-4">Please log in to start searching</p>} */}
        <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto relative">
          <div
            className={`w-full flex flex-col rounded-3xl bg-secondary/40 dark:bg-secondary/30 p-2 flex flex-col gap-1 border transition-all duration-200 ${
              isTextareaFocused ? "border-[hsl(var(--border-focus))]" : "border-neutral-200 dark:border-neutral-800"
            }`}
          >
            <TextareaAutosize
              placeholder={user ? "Start typing here..." : "Please log in to search..."}
              className="w-full p-2 rounded resize-none bg-transparent text-sm text-base text-foreground placeholder:text-muted-foreground border-none focus:outline-none"
              style={{ width: "100%" }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={isSubmitting || !user}
              autoFocus={!!user}
              minRows={2}
              maxRows={10}
              onFocus={() => setIsTextareaFocused(true)}
              onBlur={() => setIsTextareaFocused(false)}
            />
            {/* Control Bar: Select Model, Search mode, Attachments and Submit Button */}
            <div className="flex flex-row items-center gap-1 justify-between flex-wrap pt-10">
              <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-sm font-normal border-none flex items-center rounded-xl pl-2 pr-1 h-8"
                      disabled={!user}
                    >
                      {models.find((m) => m.value === selectedModel)?.label}
                      <ChevronsUpDown className="ml-1 h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="min-w-[200px] max-h-[300px] overflow-y-auto">
                    {Object.entries(groupedModels).map(([provider, providerModels]) => (
                      <div key={provider}>
                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{provider}</div>
                        {providerModels.map((model) => (
                          <DropdownMenuItem
                            key={model.value}
                            onClick={() => setSelectedModel(model.value)}
                            className="pl-4"
                          >
                            {model.label}
                          </DropdownMenuItem>
                        ))}
                      </div>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        type="button"
                        onClick={() => setIsGlobeEnabled(!isGlobeEnabled)}
                        disabled={!user}
                        className={`rounded-xl h-8 w-8 transition-colors
                          ${
                            isGlobeEnabled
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
                      {isGlobeEnabled ? "Disable Web Search" : "Enable Web Search"}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="absolute bottom-2 right-2 flex items-center gap-1">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  onClick={handleFileUpload}
                  disabled={!user}
                  className="rounded-xl h-8 w-8"
                >
                  <Paperclip className="h-4 w-4 p-0" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  type="submit"
                  disabled={isSubmitting || !query.trim() || !user}
                  className="rounded-2xl bg-zinc-300 hover:bg-zinc-200 dark:bg-zinc-600 dark:hover:bg-zinc-500"
                >
                  <SendHorizonal className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  )
}
