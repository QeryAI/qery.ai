"use client"

import React from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface CitationProps {
  citation: {
    url: string
    title: string
    content: string
    score?: number
  }
  index: number
}

export function Citation({ citation, index }: CitationProps) {
  // Extract domain from URL for favicon
  const getDomain = (url: string) => {
    try {
      const domain = new URL(url).hostname
      return domain.replace('www.', '')
    } catch {
      return url
    }
  }

  const domain = getDomain(citation.url)
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors cursor-pointer"
            onClick={() => window.open(citation.url, '_blank')}
          >
            <img
              src={faviconUrl}
              alt={domain}
              className="w-4 h-4 rounded-full"
              onError={(e) => {
                // Fallback to a generic icon if favicon fails to load
                const target = e.target as HTMLImageElement
                target.style.display = 'none'
                const parent = target.parentElement
                if (parent) {
                  parent.innerHTML = '<div class="w-4 h-4 rounded-full bg-gray-400 flex items-center justify-center text-xs text-white font-bold">•</div>'
                }
              }}
            />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-sm p-0">
          <Card
            className="border-0 shadow-lg cursor-pointer hover:shadow-xl transition-shadow"
            onClick={() => window.open(citation.url, '_blank')}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium line-clamp-2">
                {citation.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <CardDescription className="text-xs line-clamp-3 mb-2">
                {citation.content}
              </CardDescription>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <img
                  src={faviconUrl}
                  alt={domain}
                  className="w-4 h-4 rounded-full"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />
                <span className="truncate">{domain}</span>
              </div>
            </CardContent>
          </Card>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}