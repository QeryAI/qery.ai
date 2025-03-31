"use client"

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { SendHorizonal, Paperclip, Globe } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { useRouter } from 'next/navigation'

export default function SearchPage() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGlobeEnabled, setIsGlobeEnabled] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
        <h1 className="text-2xl md:text-3xl font-bold mb-4 md:whitespace-nowrap">
          Ask anything
        </h1>
        <form onSubmit={handleSubmit} className="w-full max-w-xl relative">
          <Textarea
            placeholder="Start typing here..."
            className="w-full p-4 pb-12 rounded-3xl resize-none bg-secondary/40 dark:bg-secondary/30"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isSubmitting}
            autoFocus
            rows={Math.max(2, query.split('\n').length)}
          />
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
              onClick={() => setIsGlobeEnabled(!isGlobeEnabled)}
              className={`rounded-lg ${isGlobeEnabled ? 'text-primary' : 'text-muted-foreground'}`}
            >
              <Globe className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={handleFileUpload}
              className="rounded-lg"
            >
              <Paperclip className="h-4 w-4" />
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
        </form>
      </div>
    </>
  )
}
