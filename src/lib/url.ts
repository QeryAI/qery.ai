/** Hostname of a URL without a "www." prefix; falls back to the input if it isn't a valid URL. */
export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace("www.", "")
  } catch {
    return url
  }
}
