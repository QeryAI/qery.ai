// File: components/Sidebar.tsx
"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { ModeToggle } from "@/components/mode-toggle"
import { FileText, HelpCircle, Info, Mail, MoreVertical, Github, PanelLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet-left"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/components/auth-provider"


export default function Sidebar() {
  const [open, setOpen] = useState(false)
  // const [isSidebarEllipsisOpen, setIsSidebarEllipsisOpen] = useState(false)

  const [isContentOpaque, setIsContentOpaque] = useState(false)
  const { user, logout } = useAuth()

  const handleClose = () => setOpen(false)

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => setIsContentOpaque(true), 300); // Delay content opacity change
      return () => clearTimeout(timer);
    } else {
      setIsContentOpaque(false);
    }
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="fixed top-3 left-4 w-10 h-10 z-50 rounded-lg hover:bg-transparent">
          <PanelLeft className="h-4 w-4" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="p-0 bg-background transition-opacity duration-300 sm:max-w-[80%] md:max-w-[300px] lg:max-w-[25%]"
      >
        <div className={`h-full transition-opacity duration-300 ${isContentOpaque ? 'opacity-100' : 'opacity-0'}`}>
          <div className="h-16 p-4 flex items-center">
            <Button variant="ghost" size="icon" className="w-10 h-10 rounded-lg" onClick={handleClose}>
              <PanelLeft className="h-4 w-4" />
            </Button>
            <Link href="/" className="ml-4" onClick={handleClose}>
              <Image 
                src="/logo-light-theme.png"
                alt="QeryAI"
                width={100}
                height={40}
                className="dark:hidden"
                />
              <Image 
                src="/logo-dark-theme.png"
                alt="QeryAI"
                width={100}
                height={40}
                className="hidden dark:block"
              />
            </Link>
          </div>
          <div className="flex flex-col h-[calc(100%-8rem)]">
            <div className="flex-grow p-4">
              {/* TODO: Add sidebar navigation items here */}
            </div>
          </div>
          <div className="h-16 px-4 py-0 flex items-center justify-between z-50 md:hidden">
            <div>
              {user && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full">
                      <Avatar>
                        <AvatarImage src={user.avatar} alt={user.email} />
                        <AvatarFallback>{user.email[0]}</AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>Profile</DropdownMenuItem>
                    <DropdownMenuItem>Settings</DropdownMenuItem>
                    <DropdownMenuItem onClick={logout}>Logout</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <div className="flex justify-end">
              <ModeToggle />
              {/* <DropdownMenu open={isSidebarEllipsisOpen} onOpenChange={setIsSidebarEllipsisOpen}> */}
              <DropdownMenu>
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
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
