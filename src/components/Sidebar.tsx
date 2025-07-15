"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { ModeToggle } from "@/components/mode-toggle"
import { FileText, HelpCircle, Info, Mail, MoreVertical, Github, PanelLeft, PlusIcon, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet-left"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { UserAvatar } from "@/components/auth/user-avatar"
import { useAuth } from "@/components/auth/auth-provider"
import { useInitialQuery } from "@/context/InitialQueryContext"
import { v4 as uuidv4 } from "uuid"

export default function Sidebar() {
  const [open, setOpen] = useState(false)
  const [isContentOpaque, setIsContentOpaque] = useState(false)
  const { user } = useAuth()
  const { setInitialQuery } = useInitialQuery()
  const router = useRouter()

  const handleClose = () => setOpen(false)

  const handleNewChat = () => {
    if (!user) {
      router.push("/search")
      handleClose()
      return
    }

    const searchId = uuidv4()
    setInitialQuery("")
    router.push(`/q/${searchId}`)
    handleClose()
  }

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => setIsContentOpaque(true), 300)
      return () => clearTimeout(timer)
    } else {
      setIsContentOpaque(false)
    }
  }, [open])

  return (
    <>
      {/* Fixed narrow sidebar with icons - overlaps navbar PanelLeft */}
      <div className="fixed left-0 top-0 h-full w-16 mx-1 bg-transparent z-50 flex flex-col">
        {/* PanelLeft button - positioned to overlap navbar */}
        <div className="h-16 flex items-center justify-center">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="w-10 h-10 rounded-lg hover:bg-transparent">
                <PanelLeft className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="p-0 bg-background transition-opacity duration-300 sm:max-w-[50%] md:max-w-[33%] lg:max-w-[25%] xl:max-w-[20%]"
            >
              <div
                className={`h-full flex flex-col transition-opacity duration-300 ${isContentOpaque ? "opacity-100" : "opacity-0"}`}
              >
                {/* Header with logo and close button */}
                <div className="h-16 p-4 flex items-center flex-shrink-0">
                  <Button variant="ghost" size="icon" className="w-10 h-10 rounded-lg" onClick={handleClose}>
                    <PanelLeft className="h-4 w-4" />
                  </Button>
                  <Link href="/" className="ml-4" onClick={handleClose}>
                    <Image src="/logo-light-theme.png" alt="QeryAI" width={100} height={40} className="dark:hidden" />
                    <Image
                      src="/logo-dark-theme.png"
                      alt="QeryAI"
                      width={100}
                      height={40}
                      className="hidden dark:block"
                    />
                  </Link>
                </div>

                {/* Navigation items - Fixed, not scrollable */}
                <div className="flex-shrink-0 px-4">
                  <div className="space-y-1">
                    <Button
                      variant="ghost"
                      onClick={handleNewChat}
                      className="w-full justify-start gap-3 h-10 px-3 rounded-lg hover:bg-muted"
                    >
                      <PlusIcon className="h-4 w-4" />
                      <span className="text-sm">New chat</span>
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        console.log("History clicked")
                        handleClose()
                      }}
                      className="w-full justify-start gap-3 h-10 px-3 rounded-lg hover:bg-muted"
                    >
                      <History className="h-4 w-4" />
                      <span className="text-sm">History</span>
                    </Button>
                  </div>
                </div>

                {/* Chat History Section - Only this part is scrollable */}
                <div className="flex-1 px-4 mt-8 overflow-y-auto">
                  <div className="text-xs font-medium text-muted-foreground mb-3 px-3">Recent Chats</div>
                  <div className="space-y-1">
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-8 px-3 rounded-lg hover:bg-muted text-sm text-muted-foreground"
                    >
                      <span className="truncate">Previous conversation...</span>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-8 px-3 rounded-lg hover:bg-muted text-sm text-muted-foreground"
                    >
                      <span className="truncate">Another chat...</span>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-8 px-3 rounded-lg hover:bg-muted text-sm text-muted-foreground"
                    >
                      <span className="truncate">Yet another conversation...</span>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-8 px-3 rounded-lg hover:bg-muted text-sm text-muted-foreground"
                    >
                      <span className="truncate">More chat history...</span>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-8 px-3 rounded-lg hover:bg-muted text-sm text-muted-foreground"
                    >
                      <span className="truncate">Even more conversations...</span>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-8 px-3 rounded-lg hover:bg-muted text-sm text-muted-foreground"
                    >
                      <span className="truncate">Last conversation example...</span>
                    </Button>
                  </div>
                </div>

                {/* Footer - Fixed at bottom, Mode Toggle and MoreVertical only on mobile */}
                <div className="flex-shrink-0 h-16 px-4 pt-2 flex items-center justify-between">
                  {user ? (
                    <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                      <UserAvatar />
                      <div className="flex flex-col min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">
                          {user.user_metadata?.full_name || user.email?.split("@")[0] || "User"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1" />
                  )}
                  <div className="flex items-center gap-1 md:hidden flex-shrink-0">
                    <ModeToggle />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-lg w-10 h-10">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuItem>
                          <Info className="mr-2 h-4 w-4" />
                          <span>About</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <FileText className="mr-2 h-4 w-4" />
                          <span>Terms</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <HelpCircle className="mr-2 h-4 w-4" />
                          <span>Help</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <a href="mailto:mail@qery.ai" className="flex items-center">
                            <Mail className="mr-2 h-4 w-4" />
                            <span>Contact</span>
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <a
                            href="https://x.com/QeryAIX"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center"
                          >
                            <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                            </svg>
                            <span>Twitter</span>
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <a
                            href="https://github.com/QeryAI/qery.ai"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center"
                          >
                            <Github className="mr-2 h-4 w-4" />
                            <span>GitHub</span>
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled>
                          <span className="text-xs">© 2025 QeryAI</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled>
                          <span className="text-xs">Made with ❤️ in India</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Navigation icons - hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-col gap-1 px-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNewChat}
            className="w-10 h-10 rounded-lg hover:bg-muted"
            title="New chat"
          >
            <PlusIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => console.log("History clicked")}
            className="w-10 h-10 rounded-lg hover:bg-muted"
            title="History"
          >
            <History className="h-4 w-4" />
          </Button>
        </div>

        {/* User avatar at bottom - only show if user is logged in and on md+ screens */}
        <div className="hidden md:block mt-auto px-3 py-4">
          {user && (
            <div className="w-8 h-8">
              <UserAvatar />
            </div>
          )}
        </div>
      </div>
    </>
  )
}
