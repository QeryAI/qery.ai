import { openai } from "@ai-sdk/openai"
import { xai } from "@ai-sdk/xai"
import { anthropic } from "@ai-sdk/anthropic"
import { mistral } from "@ai-sdk/mistral"
import { deepseek } from "@ai-sdk/deepseek"

export function getModelProvider(modelId: string) {
  console.log("🤖 Getting provider for model:", modelId)

  try {
    // Check environment variables and provide helpful error messages
    const checkEnvVar = (varName: string, providerName: string) => {
      if (!process.env[varName]) {
        console.error(`❌ Missing environment variable: ${varName} for ${providerName}`)
        throw new Error(`${providerName} API key not configured. Please set ${varName} environment variable.`)
      }
    }

    // xAI models (Grok)
    if (modelId.startsWith("grok")) {
      checkEnvVar("XAI_API_KEY", "xAI")
      return { provider: xai(modelId), providerName: "xAI" }
    }

    // OpenAI models
    if (modelId.startsWith("gpt") || modelId.includes("openai")) {
      checkEnvVar("OPENAI_API_KEY", "OpenAI")
      return { provider: openai(modelId.replace("openai-", "")), providerName: "OpenAI" }
    }

    // Anthropic models (Claude)
    if (modelId.startsWith("claude")) {
      checkEnvVar("ANTHROPIC_API_KEY", "Anthropic")
      return { provider: anthropic(modelId), providerName: "Anthropic" }
    }

    // Mistral models
    if (modelId.startsWith("mistral")) {
      checkEnvVar("MISTRAL_API_KEY", "Mistral")
      return { provider: mistral(modelId), providerName: "Mistral" }
    }

    // DeepSeek models
    if (modelId.startsWith("deepseek")) {
      checkEnvVar("DEEPSEEK_API_KEY", "DeepSeek")
      return { provider: deepseek(modelId), providerName: "DeepSeek" }
    }

    // Default to OpenAI if available
    console.log("⚠️ Unknown model, attempting to use OpenAI:", modelId)
    checkEnvVar("OPENAI_API_KEY", "OpenAI")
    return { provider: openai("gpt-4o"), providerName: "OpenAI" }
  } catch (error) {
    console.error("❌ Error getting model provider:", error)
    throw error
  }
}
