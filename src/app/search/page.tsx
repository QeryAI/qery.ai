"use client"

import { useState } from 'react'
import { Textarea } from "@/components/ui/textarea"

export default function HomePage() {
  const [text, setText] = useState('')

  return (
    <div className="flex flex-col items-center justify-center p-4 text-center">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-8 md:whitespace-nowrap">
      Search anything with AI
      </h1>
      <Textarea
        placeholder="Start typing here..."
        className="w-full h-40 rounded"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoFocus
      />
    </div>
  )
}
