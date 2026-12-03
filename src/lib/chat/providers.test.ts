import { beforeEach, describe, expect, it, vi } from "vitest"

const { fake } = vi.hoisted(() => ({
  fake: (name: string) => vi.fn((id: string) => ({ sdk: name, id })),
}))

vi.mock("@ai-sdk/openai", () => ({ openai: fake("openai") }))
vi.mock("@ai-sdk/xai", () => ({ xai: fake("xai") }))
vi.mock("@ai-sdk/anthropic", () => ({ anthropic: fake("anthropic") }))
vi.mock("@ai-sdk/mistral", () => ({ mistral: fake("mistral") }))
vi.mock("@ai-sdk/deepseek", () => ({ deepseek: fake("deepseek") }))

import { getModelProvider } from "./providers"

const KEYS = ["OPENAI_API_KEY", "XAI_API_KEY", "ANTHROPIC_API_KEY", "MISTRAL_API_KEY", "DEEPSEEK_API_KEY"]

describe("getModelProvider", () => {
  beforeEach(() => {
    for (const key of KEYS) vi.stubEnv(key, "test-key")
  })

  it.each([
    ["grok-3", "xai", "xAI", "grok-3"],
    ["gpt-4o", "openai", "OpenAI", "gpt-4o"],
    ["openai-o3", "openai", "OpenAI", "o3"],
    ["claude-sonnet-4", "anthropic", "Anthropic", "claude-sonnet-4"],
    ["mistral-large-latest", "mistral", "Mistral", "mistral-large-latest"],
    ["deepseek-chat", "deepseek", "DeepSeek", "deepseek-chat"],
  ])("routes %s to %s", (modelId, sdk, providerName, sdkModelId) => {
    expect(getModelProvider(modelId)).toEqual({ provider: { sdk, id: sdkModelId }, providerName })
  })

  it("falls back to OpenAI gpt-4o for unknown models", () => {
    expect(getModelProvider("llama-3")).toEqual({
      provider: { sdk: "openai", id: "gpt-4o" },
      providerName: "OpenAI",
    })
  })

  it.each([
    ["grok-3", "XAI_API_KEY", "xAI"],
    ["gpt-4o", "OPENAI_API_KEY", "OpenAI"],
    ["claude-sonnet-4", "ANTHROPIC_API_KEY", "Anthropic"],
    ["mistral-small", "MISTRAL_API_KEY", "Mistral"],
    ["deepseek-chat", "DEEPSEEK_API_KEY", "DeepSeek"],
    ["unknown-model", "OPENAI_API_KEY", "OpenAI"],
  ])("throws a clear error for %s when %s is missing", (modelId, key, providerName) => {
    vi.stubEnv(key, "")
    expect(() => getModelProvider(modelId)).toThrow(
      `${providerName} API key not configured. Please set ${key} environment variable.`,
    )
  })
})
