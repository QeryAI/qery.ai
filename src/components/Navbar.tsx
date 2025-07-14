"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { ModeToggle } from "@/components/mode-toggle"
import { PanelLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetTrigger } from "@/components/ui/sheet"
import { LoginModal } from "@/components/auth/login-modal"
import { UserAvatar } from "@/components/auth/user-avatar"
import { useAuth } from "@/components/auth/auth-provider"

const Navbar = () => {
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const { user, loading } = useAuth()
  const router = useRouter()

  // Close login modal when user is authenticated
  useEffect(() => {
    if (user && loginModalOpen) {
      setLoginModalOpen(false)
      // Redirect to search page after successful login
      router.push("/search")
    }
  }, [user, loginModalOpen, router])

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center bg-background">
        <div className="container mx-auto px-4 flex items-center justify-between h-16">
          <div className="flex items-center">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="w-10 h-10 rounded-lg hover:bg-transparent">
                  <PanelLeft className="h-5 w-5 opacity-0" />
                </Button>
              </SheetTrigger>
            </Sheet>
            <Link href="/" className="ml-4">
              <Image src="/logo-light-theme.png" alt="QeryAI" width={100} height={40} className="dark:hidden" />
              <Image src="/logo-dark-theme.png" alt="QeryAI" width={100} height={40} className="hidden dark:block" />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            {!loading && (
              <>
                {!user ? (
                  <Button variant="outline" className="rounded-lg px-4" onClick={() => setLoginModalOpen(true)}>Login</Button>
                ) : (
                  <div className="hidden md:block">
                    <UserAvatar />
                  </div>
                )}
              </>
            )}
            <div className="hidden md:block">
              <ModeToggle />
            </div>
          </div>
        </div>
      </nav>

      <LoginModal open={loginModalOpen} onOpenChange={setLoginModalOpen} />
    </>
  )
}

export default Navbar
