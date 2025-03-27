"use client"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { MoreVertical, Mail, Twitter, Github, Info, Contact, HelpCircle, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const Footer = () => {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 bg-transparent md:flex hidden">
      <div className="container mx-auto px-4 py-2">
        {pathname === "/" ? (
          <div className="flex justify-between items-center text-sm">
            <div className="flex-1 flex justify-end items-center space-x-4">
              <a href="mailto:mail@qery.ai">
                <Button variant="ghost" size="icon" className="rounded-lg">
                    <Mail className="h-4 w-4" >
                    </Mail>
                </Button>
              </a>
              <a href="https://x.com/QeryAIX" target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="icon" className="rounded-lg">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </Button>
              </a>
              <a href="https://github.com/QeryAI/qery.ai" target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="icon" className="rounded-lg">
                  <Github className="h-4 w-4" >
                  </Github>
                </Button>
              </a>
              <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>
                    <Info className="mx-2 h-4 w-4" />
                    <span>About</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <FileText className="mx-2 h-4 w-4" />
                    <span>Terms</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <HelpCircle className="mx-2 h-4 w-4" />
                    <span>Help</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled>© 2025 QeryAI</DropdownMenuItem>
                <DropdownMenuItem disabled>Made with ❤️ in India</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Info className="mx-2 h-4 w-4" />
                  <span>About</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <FileText className="mx-2 h-4 w-4" />
                  <span>Terms</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <HelpCircle className="mx-2 h-4 w-4" />
                  <span>Help</span>
                </DropdownMenuItem>
                <div className="flex justify-between items-center text-sm">
                  <div className="flex flex-1 justify-between items-center">
                    <a href="mailto:mail@qery.ai">
                      <Button variant="ghost" size="icon" className="rounded-lg">
                          <Mail className="h-4 w-4" >
                          </Mail>
                      </Button>
                    </a>
                    <a href="https://x.com/QeryAIX" target="_blank" rel="noopener noreferrer">
                      <Button variant="ghost" size="icon" className="rounded-lg">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                      </Button>
                    </a>
                    <a href="https://github.com/QeryAI/qery.ai" target="_blank" rel="noopener noreferrer">
                      <Button variant="ghost" size="icon" className="rounded-lg">
                        <Github className="h-4 w-4" >
                        </Github>
                      </Button>
                    </a>
                  </div>
                </div>
                <DropdownMenuItem disabled>© 2025 QeryAI</DropdownMenuItem>
                <DropdownMenuItem disabled>Made with ❤️ in India</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </footer>
  )
}

export default Footer
