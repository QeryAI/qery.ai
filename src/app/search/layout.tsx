import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'QeryAI| Search',
  description: 'Welcome to the home page',
}

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {children}
    </>
  )
}
