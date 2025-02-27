"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, ExternalLink } from "lucide-react"
import { searchExa } from "@/actions/exa-actions"
import { chatWithOpenAI } from "@/actions/openai-actions"
import { useSearchParams } from "next/navigation"


interface SearchResult {
  text: string;
  url: string;
  title: string;
  source: string;
}

interface SearchState {
  status: 'loading' | 'error' | 'success';
  results: SearchResult[] | null;
  summary: string | null;
}


export default function SearchResultPage() {
  const searchParams = useSearchParams()
  const query = searchParams.get('query') || ''
  const [searchState, setSearchState] = useState<SearchState>({
    status: 'loading',
    results: null,
    summary: null
  })
  const [followUpQuery, setFollowUpQuery] = useState("")

  useEffect(() => {
    const fetchData = async () => {
      if (!query) {
        setSearchState(prev => ({ ...prev, status: 'error' }))
        return
      }

      try {
        // Fetch search results
        const searchResults = await searchExa(query)
        console.log("searchResults: ", searchResults)
        setSearchState(prev => ({
          ...prev,
          results: searchResults.results.map(result => ({
            ...result,
            title: result.title || '',
            source: new URL(result.url).hostname
          })) as SearchResult[]
        }))

        // Generate summary from top sources text
        const topSourcesText = searchResults.results
          .slice(0, 5)
          .map(result => result.text)
          .join("\n\n")

        const summaryResponse = await chatWithOpenAI(
          `Summarize the following information:\n\n${topSourcesText}`
        )

        setSearchState({
          status: 'success',
          results: searchResults.results.map(result => ({
            ...result,
            title: result.title || '',
            source: new URL(result.url).hostname
          })) as SearchResult[],
          summary: summaryResponse.content
        })

      } catch (error) {
        console.error('Error fetching data:', error)
        setSearchState(prev => ({
          ...prev,
          status: 'error'
        }))
      }
    }

    fetchData()
  }, [query])

  if (searchState.status === 'error') {
    return (
      <div className="container mx-auto px-4 pt-20">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl mb-4">{query}</h1>
          <Card className="p-8 text-center">
            <h2 className="text-xl font-semibold">There was an error!</h2>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 pt-20">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Query */}
        <h1 className="text-2xl">{query}</h1>

        {/* Sources section */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-lg bg-primary/10 p-1">
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12 9a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3a3 3 0 0 0-3-3m0 8a5 5 0 0 1-5-5a5 5 0 0 1 5-5a5 5 0 0 1 5 5a5 5 0 0 1-5 5m0-12.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5Z"/>
              </svg>
            </span>
            <h2 className="font-semibold">Sources</h2>
          </div>

          <div className="overflow-x-auto pb-4">
            <div className="flex space-x-4">
              {searchState.status === 'loading' ? (
                Array(4).fill(0).map((_, i) => (
                  <Card key={i} className="w-[300px] flex-shrink-0">
                    <CardHeader className="p-4 pb-2">
                      <Skeleton className="h-4 w-24 mb-2" />
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                  </Card>
                ))
              ) : (
                searchState.results?.map((result, index) => (
                  <Card key={index} className="w-[300px] flex-shrink-0 hover:bg-muted/50">
                    <CardHeader className="p-4 pb-2">
                      <CardTitle className="text-sm font-medium">
                        <a 
                          href={result.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 hover:text-blue-500"
                        >
                          {result.source}
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <p className="text-sm line-clamp-4">{result.text}</p>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Answer section */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-lg bg-primary/10 p-1">
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12 3L1 9l11 6l11-6l-11-6M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82Z"/>
              </svg>
            </span>
            <h2 className="font-semibold">Answer</h2>
          </div>

          {searchState.status === 'loading' ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/6" />
            </div>
          ) : (
            <div className="text-sm leading-6">
              {searchState.summary}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
