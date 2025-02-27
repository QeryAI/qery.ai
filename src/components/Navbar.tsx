"use client"
import Link from "next/link"
import Image from "next/image"
import { ModeToggle } from "@/components/mode-toggle"
import { PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger } from "@/components/ui/sheet"

const Navbar = () => {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center bg-transparent">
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
        <div className="hidden md:block">
          <ModeToggle />
        </div>
      </div>
    </nav>
  )
}

export default Navbar
