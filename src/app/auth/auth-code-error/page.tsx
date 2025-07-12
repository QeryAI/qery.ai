import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function AuthCodeError({
  searchParams,
}: {
  searchParams: { error?: string }
}) {
  const error = searchParams.error

  const getErrorMessage = (errorCode?: string) => {
    switch (errorCode) {
      case "no_code":
        return "No authentication code was provided."
      case "no_session":
        return "Failed to establish a session."
      case "unexpected_error":
        return "An unexpected error occurred during authentication."
      default:
        return "There was an error processing your authentication request."
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-bold text-red-600">Authentication Error</h1>
        <p className="text-muted-foreground">{getErrorMessage(error)}</p>
        <p className="text-sm text-muted-foreground">This could be due to:</p>
        <ul className="text-sm text-muted-foreground text-left space-y-1">
          <li>• The login link has expired (links expire after 1 hour)</li>
          <li>• The link has already been used</li>
          <li>• There was a network error</li>
          <li>• Browser cookies are disabled</li>
        </ul>
        <div className="space-y-2">
          <Link href="/">
            <Button className="w-full">Go Home & Try Again</Button>
          </Link>
          <p className="text-sm text-muted-foreground">Try requesting a new login link from the home page.</p>
        </div>
        {error && (
          <details className="text-xs text-muted-foreground mt-4">
            <summary className="cursor-pointer">Technical Details</summary>
            <p className="mt-2 font-mono bg-muted p-2 rounded">Error: {error}</p>
          </details>
        )}
      </div>
    </div>
  )
}
