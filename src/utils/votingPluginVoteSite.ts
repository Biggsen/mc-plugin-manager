import type { VotingPluginVoteSite } from '../types'

/** Legacy fallback when siteId is missing on stored profiles. */
export function legacyVoteSiteIdFromServiceSite(serviceSite: string): string {
  return serviceSite
    .trim()
    .toLowerCase()
    .replace(/[.\-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

export function normalizeVoteSiteIdInput(siteId: string): string {
  return siteId
    .trim()
    .replace(/\s+/g, '_')
    .replace(/\./g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

export function voteSiteWithDefaultId(site: VotingPluginVoteSite): VotingPluginVoteSite {
  const siteId = site.siteId?.trim() || legacyVoteSiteIdFromServiceSite(site.serviceSite)
  return { ...site, siteId }
}

export function voteSiteRowReady(site: VotingPluginVoteSite): boolean {
  const normalized = voteSiteWithDefaultId(site)
  return Boolean(normalized.siteId && normalized.serviceSite.trim() && normalized.voteUrl.trim())
}
