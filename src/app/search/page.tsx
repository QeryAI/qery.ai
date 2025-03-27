"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Search, Paperclip } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { useRouter } from 'next/navigation'

export default function SearchPage() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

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
      <div className="flex flex-col flex-grow items-center justify-center p-4 text-center">
        <h1 className="text-3xl sm:text-3xl md:text-4xl font-bold mb-4 md:whitespace-nowrap">
          Ask anything
        </h1>
        <form onSubmit={handleSubmit} className="w-full max-w-lg relative">
          <Textarea
            placeholder="Start typing here..."
            className="w-full p-4 pr-12 rounded-2xl resize-none bg-secondary/40 dark:bg-secondary/30"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isSubmitting}
            autoFocus
            rows={Math.max(3, query.split('\n').length)}
          />
          <div className="absolute top-2 right-2 flex flex-col">
            <Button 
              variant="secondary" 
              size="icon" 
              type="submit"
              disabled={isSubmitting} 
              className="rounded-xl bg-zinc-300 hover:bg-zinc-200"
            >
              <Search className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-lg">
              <Paperclip className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}
