"use client"

import { useState } from 'react'
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Search, SlidersHorizontal, Paperclip } from "lucide-react"
import { searchExa } from '@/actions/exa-actions'
import { chatWithOpenAI } from '@/actions/openai-actions'

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any | null>(null); 
  const [summary, setSummary] = useState<string | null>(null);

  // const handleSearch = () => {
  //   console.log("Search query: ", query)
  // }
  const handleSearch = async () => {
    try {
      const searchResults = await searchExa(query);
      setResults(searchResults.results);
      // console.log("results: ", results);
      console.log("searchResults: ", searchResults)

      // Get the top 5 sources from the 10 fetched sources
      const topSources = searchResults.results
        .slice(0,5)
        .map((result) => result.text)
        .join("\n\n")
      
      console.log("Top 5 sources: ", topSources)

      // Generate summary using OpenAI
      const summaryPrompt = `Summarize the following information:\n\n${topSources}`;
      console.log("Summary prompt to send to OpenAI: ", summaryPrompt)

      const summaryResponse = await chatWithOpenAI(summaryPrompt)
      console.log("Answer: ", summaryResponse);
      setSummary(summaryResponse.content);

    } catch (error) {
      console.log("Search error: ", error)
    }
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // const searchQuery = query.replace(/ /g, '+');
    // window.open(`https://www.google.com/search?q=${searchQuery}`, '_blank');
    // setQuery('');
    handleSearch();
    setQuery('');
  };

  // const handleReset = () => {
  //   setQuery('');
  // };

  // const handleRefresh = () => {
  //   // TODO: Add refresh logic here
  //   console.log('Refresh clicked');
  // };

  return (
    <>
      <div className="flex flex-col flex-grow items-center justify-center p-4 text-center">
        <h1 className="text-3xl sm:text-3xl md:text-4xl font-bold mb-4 md:whitespace-nowrap">
          Ask anything
        </h1>
        <form onSubmit={handleSubmit} className="w-full max-w-lg relative">
          <Textarea
            placeholder="Start typing here..."
            className="w-full p-4 pr-12 rounded-xl resize-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            rows={Math.max(3, query.split('\n').length)}
          />
          <div className="absolute top-1 right-1 flex flex-col">
            <Button variant="ghost" size="icon" type="submit" className="rounded-lg">
              <Search className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-lg">
              <Paperclip className="h-5 w-5" />
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}
