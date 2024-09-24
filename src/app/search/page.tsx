"use client"

import { useState } from 'react'
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Search, SlidersHorizontal } from "lucide-react"


export default function SearchPage() {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const searchQuery = text.replace(/ /g, '+');
    window.open(`https://www.google.com/search?q=${searchQuery}`, '_blank');
    setText('');
  };

  const handleReset = () => {
    setText('');
  };

  const handleRefresh = () => {
    // TODO: Add refresh logic here
    console.log('Refresh clicked');
  };

  return (
    <>
      <div className="flex flex-col flex-grow items-center justify-center p-4 text-center">
        <h1 className="text-3xl sm:text-3xl md:text-4xl font-bold mb-4 md:whitespace-nowrap">
          Ask any question
        </h1>
        <form onSubmit={handleSubmit} className="w-full max-w-lg relative">
          <Textarea
            placeholder="Start typing here..."
            className="w-full p-4 pr-12 rounded-md resize-none"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
            rows={Math.max(3, text.split('\n').length)}
          />
          <div className="absolute top-1 right-1 flex flex-col">
            <Button variant="ghost" size="icon" type="submit" className="rounded-md">
              <Search className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-md">
              <SlidersHorizontal className="h-5 w-5" />
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}
