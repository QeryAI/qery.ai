import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'QeryAI | Search',
  description: 'Search anything',
}

export default function SearchLayout({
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
