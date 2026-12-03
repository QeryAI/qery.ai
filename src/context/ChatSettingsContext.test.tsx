// @vitest-environment jsdom
import type { ReactNode } from "react"
import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { ChatSettingsProvider, useChatSettings } from "./ChatSettingsContext"

const wrapper = ({ children }: { children: ReactNode }) => <ChatSettingsProvider>{children}</ChatSettingsProvider>
const render = () => renderHook(() => useChatSettings(), { wrapper })
const saved = () => JSON.parse(window.localStorage.getItem("chatSettings")!)

beforeEach(() => {
  window.localStorage.clear()
})

describe("ChatSettingsContext", () => {
  it("starts with gpt-4o and web search off", () => {
    const { result } = render()
    expect(result.current.selectedModel).toBe("gpt-4o")
    expect(result.current.webSearchEnabled).toBe(false)
  })

  it("loads saved settings from localStorage", () => {
    window.localStorage.setItem("chatSettings", JSON.stringify({ model: "claude-sonnet-4", webSearch: true }))
    const { result } = render()
    expect(result.current.selectedModel).toBe("claude-sonnet-4")
    expect(result.current.webSearchEnabled).toBe(true)
    expect(saved()).toEqual({ model: "claude-sonnet-4", webSearch: true })
  })

  it("falls back to defaults for missing saved fields", () => {
    window.localStorage.setItem("chatSettings", JSON.stringify({}))
    const { result } = render()
    expect(result.current.selectedModel).toBe("gpt-4o")
    expect(result.current.webSearchEnabled).toBe(false)
  })

  it("ignores corrupt saved settings", () => {
    window.localStorage.setItem("chatSettings", "{not json")
    const { result } = render()
    expect(result.current.selectedModel).toBe("gpt-4o")
    expect(saved()).toEqual({ model: "gpt-4o", webSearch: false })
  })

  it("updates and persists each setting", () => {
    const { result } = render()

    act(() => result.current.setSelectedModel("grok-3"))
    expect(result.current.selectedModel).toBe("grok-3")
    expect(saved()).toEqual({ model: "grok-3", webSearch: false })

    act(() => result.current.setWebSearchEnabled(true))
    expect(result.current.webSearchEnabled).toBe(true)
    expect(saved()).toEqual({ model: "grok-3", webSearch: true })
  })

  it("sets both settings at once", () => {
    const { result } = render()
    act(() => result.current.setSettings("deepseek-chat", true))
    expect(saved()).toEqual({ model: "deepseek-chat", webSearch: true })
  })

  it("resets to defaults", () => {
    const { result } = render()
    act(() => result.current.setSettings("deepseek-chat", true))
    act(() => result.current.resetToDefaults())
    expect(result.current.selectedModel).toBe("gpt-4o")
    expect(result.current.webSearchEnabled).toBe(false)
    expect(saved()).toEqual({ model: "gpt-4o", webSearch: false })
  })

  it("throws when used outside the provider", () => {
    // React rethrows render errors through jsdom's window "error" event; keep it out of the output.
    const silence = (e: ErrorEvent) => e.preventDefault()
    window.addEventListener("error", silence)
    expect(() => renderHook(() => useChatSettings())).toThrow(
      "useChatSettings must be used within ChatSettingsProvider",
    )
    window.removeEventListener("error", silence)
  })
})
