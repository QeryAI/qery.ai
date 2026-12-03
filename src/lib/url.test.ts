import { describe, expect, it } from "vitest"
import { getDomain } from "./url"

describe("getDomain", () => {
  it("returns the hostname", () => {
    expect(getDomain("https://docs.example.com/a/b?c=1")).toBe("docs.example.com")
  })

  it("strips a www. prefix", () => {
    expect(getDomain("https://www.example.com/page")).toBe("example.com")
  })

  it("falls back to the input for invalid URLs", () => {
    expect(getDomain("not a url")).toBe("not a url")
    expect(getDomain("")).toBe("")
  })
})
