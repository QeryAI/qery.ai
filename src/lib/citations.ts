export type CitationSource = {
  url: string
  title: string
  content: string
  score?: number
}

export type CitationSegment =
  | { type: "text"; text: string }
  | { type: "citation"; citation: CitationSource; index: number; offset: number }

/**
 * Splits text on citation markers like [1], [2]. Markers are 1-indexed in the text and
 * 0-indexed in `citations`. Markers with no matching citation are kept as plain text.
 */
export function splitCitations(text: string, citations?: CitationSource[]): CitationSegment[] {
  if (!citations || citations.length === 0) {
    return [{ type: "text", text }]
  }

  const citationRegex = /\[(\d+)\]/g
  const segments: CitationSegment[] = []
  let lastIndex = 0
  let match

  while ((match = citationRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", text: text.slice(lastIndex, match.index) })
    }

    const citationIndex = parseInt(match[1]) - 1
    const citation = citations[citationIndex]

    if (citation) {
      segments.push({ type: "citation", citation, index: citationIndex, offset: match.index })
    } else {
      segments.push({ type: "text", text: match[0] })
    }

    lastIndex = citationRegex.lastIndex
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", text: text.slice(lastIndex) })
  }

  return segments.length > 0 ? segments : [{ type: "text", text }]
}
