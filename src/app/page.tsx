import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { PlusIcon } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center justify-center p-4 text-center">
      {/* <div className="w-full max-w-3xl aspect-[4/1] sm:aspect-[5/1] mb-4 relative">
        <Image
          src="/logo-light-theme.png"
          alt="QeryAI"
          fill
          className="object-contain dark:hidden"
        />
        <Image
          src="/logo-dark-theme.png"
          alt="QeryAI"
          fill
          className="object-contain hidden dark:block"
        />
      </div> */}
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 md:whitespace-nowrap">
        <span className="sm:inline block">Curiosity </span>
        <span className="sm:inline block">🤝 </span>
        <span className="sm:inline block">Intelligence</span>
      </h1>
      <h2 className="text-lg sm:text-xl md:text-2xl mb-4">
        Answer anything with AI
      </h2>
      <Link href="/search">
        <Button variant="outline" className="flex items-center rounded-lg dark:bg-transparent">
          <PlusIcon className="mr-1 h-4 w-4" />
          Start a new search
        </Button>
      </Link>
    </div>
  )
}
