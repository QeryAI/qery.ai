"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import TextareaAutosize from "react-textarea-autosize"
import { Brain, SendHorizonal, Paperclip, Globe, ChevronsUpDown } from "lucide-react"
import { v4 as uuidv4 } from "uuid"
import { useRouter } from "next/navigation"

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const models = [
  { label: "Grok 3", value: "grok-3" },
  { label: "Grok 2", value: "grok-2" },
  { label: "OpenAI GPT-4.1", value: "gpt-4-1" },
  { label: "OpenAI GPT-4o", value: "gpt-4o" },
  { label: "OpenAI GPT-3.5", value: "gpt-3.5" },
  { label: "Claude 3.7 Sonnet", value: "claude-3.7" },
  { label: "Claude 3.5 Sonnet", value: "claude-3.5" },
  { label: "DeepSeek", value: "deepseek" },
  { label: "Mistral", value: "mistral" },
  { label: "Llama", value: "llama" },
];

export default function SearchPage() {
  const router = useRouter()
  const [isTextareaFocused, setIsTextareaFocused] = useState(false);
  const [query, setQuery] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGlobeEnabled, setIsGlobeEnabled] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedModel, setSelectedModel] = useState(models[0].value);

  const handleFileUpload = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      // Handle the uploaded files here
      console.log('Files:', files)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || isSubmitting) return

    setIsSubmitting(true)
    try {
      const searchId = uuidv4()
      // Clear form and redirect with query as searchParams
      setQuery('')
      router.push(`/q/${searchId}?query=${encodeURIComponent(query.trim())}`)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div className="flex flex-col flex-grow items-center justify-center p-8 text-center">
        <h1 className="text-bold text-lg md:text-xl xl:text-2xl mb-4 md:whitespace-nowrap">
          Ask anything
        </h1>
        <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto relative">
          <div
            className={`w-full flex flex-col rounded-3xl bg-secondary/40 dark:bg-secondary/30 p-2 flex flex-col gap-1 border transition-all duration-200 ${
              isTextareaFocused
                ? "border-[hsl(var(--border-focus))]"
                : "border-neutral-200 dark:border-neutral-800"
              }`
            }
          >
            <TextareaAutosize
              placeholder="Start typing here..."
              className="w-full p-2 rounded resize-none bg-transparent text-sm text-base text-white placeholder:text-muted-foreground border-none"
              style={{ width: '100%' }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={isSubmitting}
              autoFocus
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
                    <Button variant="ghost" className="text-sm font-normal border-none flex items-center rounded-xl pl-2 pr-1 h-8">
                      {models.find((m) => m.value === selectedModel)?.label}
                      <ChevronsUpDown className="ml-1 h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-neutral-800 text-white border-none min-w-[180px]">
                    {models.map((model) => (
                      <DropdownMenuItem key={model.value} onClick={() => setSelectedModel(model.value)}>
                        {model.label}
                      </DropdownMenuItem>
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
                        className={`rounded-xl h-8 w-8 transition-colors
                          ${isGlobeEnabled
                            ? "bg-blue-100 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400 hover:text-neutral-400 dark:hover:text-neutral-400"
                            : "text-muted-foreground hover:text-blue-500 dark:hover:text-blue-400"}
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
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  multiple
                />
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  onClick={handleFileUpload}
                  className="rounded-xl h-8 w-8"
                >
                  <Paperclip className="h-4 w-4 p-0" />
                </Button>
                <Button 
                  variant="secondary"
                  size="icon"
                  type="submit"
                  disabled={isSubmitting || !query.trim()} 
                  className="rounded-2xl bg-zinc-300 hover:bg-zinc-200"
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
