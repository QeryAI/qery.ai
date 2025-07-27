// Provider Logos
export const ProviderLogos = {
  OpenAI: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
    </svg>
  ),
  xAI: () => (
    <svg width="20" height="20" viewBox="0 0 100 100" fill="currentColor">
      <path d="M50 10L85 40H65L50 25L35 40H15L50 10Z" />
      <path d="M50 90L15 60H35L50 75L65 60H85L50 90Z" />
      <path d="M10 50L40 15V35L25 50L40 65V85L10 50Z" />
      <path d="M90 50L60 85V65L75 50L60 35V15L90 50Z" />
    </svg>
  ),
  Anthropic: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M7 3h10l3 18H4L7 3z" />
      <path d="M8.5 7L6 17h2l.5-2h3l.5 2h2L11.5 7h-3zm1.25 2.5L10.75 13h-2l1-3.5z" />
    </svg>
  ),
  Mistral: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 3h18v18H3V3zm15 15V6H6v12h12z" />
      <rect x="9" y="9" width="6" height="6" fill="currentColor" />
      <rect x="7" y="7" width="2" height="2" fill="currentColor" />
      <rect x="15" y="7" width="2" height="2" fill="currentColor" />
      <rect x="7" y="15" width="2" height="2" fill="currentColor" />
      <rect x="15" y="15" width="2" height="2" fill="currentColor" />
    </svg>
  ),
  DeepSeek: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" />
      <circle cx="8" cy="10" r="1.5" fill="currentColor" />
      <circle cx="16" cy="10" r="1.5" fill="currentColor" />
      <path d="M8 16c1.5 2 6.5 2 8 0" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1" opacity="0.3" />
    </svg>
  ),
}

// Model Logos (for specific models that have unique branding)
export const ModelLogos = {
  "claude-3-5-sonnet-20241022": () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M7 3h10l3 18H4L7 3z" />
      <path d="M8.5 7L6 17h2l.5-2h3l.5 2h2L11.5 7h-3zm1.25 2.5L10.75 13h-2l1-3.5z" />
    </svg>
  ),
  "claude-3-opus-20240229": () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M7 3h10l3 18H4L7 3z" />
      <path d="M8.5 7L6 17h2l.5-2h3l.5 2h2L11.5 7h-3zm1.25 2.5L10.75 13h-2l1-3.5z" />
      <circle cx="18" cy="6" r="2" fill="gold" />
    </svg>
  ),
  "claude-3-haiku-20240307": () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M7 3h10l3 18H4L7 3z" />
      <path d="M8.5 7L6 17h2l.5-2h3l.5 2h2L11.5 7h-3zm1.25 2.5L10.75 13h-2l1-3.5z" />
      <rect x="16" y="4" width="6" height="1" fill="currentColor" />
      <rect x="16" y="6" width="4" height="1" fill="currentColor" />
      <rect x="16" y="8" width="5" height="1" fill="currentColor" />
    </svg>
  ),
}

// Helper function to get provider logo
export function getProviderLogo(provider: string) {
  const LogoComponent = ProviderLogos[provider as keyof typeof ProviderLogos]
  return LogoComponent ? <LogoComponent /> : null
}

// Helper function to get model logo
export function getModelLogo(modelValue: string) {
  const LogoComponent = ModelLogos[modelValue as keyof typeof ModelLogos]
  return LogoComponent ? <LogoComponent /> : null
}
