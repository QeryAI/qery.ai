// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { Citation } from "./citation"

const citation = { url: "https://www.example.com/article", title: "An article", content: "Body text" }

describe("Citation", () => {
  it("shows the source's favicon, labelled with its domain", () => {
    render(<Citation citation={citation} index={0} />)
    const img = screen.getByAltText("example.com")
    expect(img).toHaveAttribute("src", "https://www.google.com/s2/favicons?domain=example.com&sz=32")
  })

  it("opens the source in a new tab when clicked", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null)
    render(<Citation citation={citation} index={0} />)
    fireEvent.click(screen.getByRole("button"))
    expect(open).toHaveBeenCalledWith("https://www.example.com/article", "_blank")
  })

  it("replaces a broken favicon with a fallback dot", () => {
    render(<Citation citation={citation} index={0} />)
    const button = screen.getByRole("button")
    fireEvent.error(screen.getByAltText("example.com"))
    expect(button.querySelector("img")).toBeNull()
    expect(button).toHaveTextContent("•")
  })
})
