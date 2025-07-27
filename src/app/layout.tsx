import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "@/app/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/components/auth/auth-provider"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import Sidebar from "@/components/Sidebar"
import { InitialQueryProvider } from "@/context/InitialQueryContext"
import { ChatSettingsProvider } from "@/context/ChatSettingsContext"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "QeryAI",
  description: "Answer anything with AI",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthProvider>
            <InitialQueryProvider>
              <ChatSettingsProvider>
                <div className="flex flex-col min-h-screen bg-background text-foreground">
                  <Navbar />
                  <Sidebar />
                  <main className="flex flex-grow items-center justify-center">{children}</main>
                  <Footer />
                </div>
              </ChatSettingsProvider>
            </InitialQueryProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
