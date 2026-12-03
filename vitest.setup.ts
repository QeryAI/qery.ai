import "@testing-library/jest-dom/vitest"
import { afterEach, beforeEach, vi } from "vitest"

// Node >= 25 defines its own localStorage/sessionStorage globals, which are undefined
// without --localstorage-file and shadow jsdom's. Use jsdom's Web Storage instead.
const jsdom = (globalThis as { jsdom?: { window: Window } }).jsdom
if (jsdom) {
  for (const key of ["localStorage", "sessionStorage"] as const) {
    Object.defineProperty(globalThis, key, { value: jsdom.window[key], configurable: true, writable: true })
  }
}

// The app logs heavily; keep test output readable.
beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(async () => {
  if (typeof document !== "undefined") {
    const { cleanup } = await import("@testing-library/react")
    cleanup()
  }
})
