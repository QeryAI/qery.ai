'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { ModeToggle } from '@/components/mode-toggle'


const Navbar = () => {
  const pathname = usePathname()

  return (

    <nav className="fixed top-0 left-0 right-0 z-50 bg-transparent">
      <div className="container mx-auto px-4 py-2 flex flex-none justify-between items-center">
        {pathname === '/search' && (
          <Link href="/">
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
        )}
        {pathname === '/' && <div></div>}
        <ModeToggle />
      </div>
    </nav>
  )
}

export default Navbar