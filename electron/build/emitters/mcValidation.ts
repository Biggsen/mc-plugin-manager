export function mcTebexSubdomainError(inputs: { mcTebexSubdomain?: string }): string | null {
  const subdomain = String(inputs.mcTebexSubdomain ?? '').trim()
  if (!subdomain) {
    return 'MyCommand requires a Tebex subdomain (for https://[subdomain].tebex.io)'
  }
  return null
}
