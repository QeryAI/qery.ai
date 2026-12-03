import { describe, expect, it } from "vitest"
import { splitCitations, type CitationSource } from "./citations"

const sources: CitationSource[] = [
  { url: "https://a.com", title: "A", content: "a" },
  { url: "https://b.com", title: "B", content: "b" },
]

describe("splitCitations", () => {
  it("returns the text unchanged when there are no citations", () => {
    expect(splitCitations("See [1].")).toEqual([{ type: "text", text: "See [1]." }])
    expect(splitCitations("See [1].", [])).toEqual([{ type: "text", text: "See [1]." }])
  })

  it("maps 1-indexed markers to 0-indexed citations", () => {
    expect(splitCitations("Fact [1] here", sources)).toEqual([
      { type: "text", text: "Fact " },
      { type: "citation", citation: sources[0], index: 0, offset: 5 },
      { type: "text", text: " here" },
    ])
  })

  it("handles several and adjacent markers", () => {
    const segments = splitCitations("X [2][1]", sources)
    expect(segments.map((s) => (s.type === "citation" ? s.index : s.text))).toEqual(["X ", 1, 0])
  })

  it("keeps markers with no matching citation as text", () => {
    expect(splitCitations("bad [9] and [0]", sources)).toEqual([
      { type: "text", text: "bad " },
      { type: "text", text: "[9]" },
      { type: "text", text: " and " },
      { type: "text", text: "[0]" },
    ])
  })

  it("returns plain text when there are no markers", () => {
    expect(splitCitations("no markers", sources)).toEqual([{ type: "text", text: "no markers" }])
  })
})
