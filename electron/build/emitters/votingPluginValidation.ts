import type { ServerProfile } from '../../types'
import { VOTING_PLUGIN_TEST_VOTE_SITE } from '../../voteSitesGenerator'

export function resolveUserVoteSitesForProfile(
  profile: ServerProfile
): { siteId: string; serviceSite: string; voteUrl: string }[] {
  const rows = profile.votingPlugin?.voteSites ?? []
  return rows
    .map((row) => ({
      siteId: String(row.siteId ?? '').trim(),
      serviceSite: String(row.serviceSite ?? '').trim(),
      voteUrl: String(row.voteUrl ?? '').trim(),
    }))
    .filter((row) => row.serviceSite.length > 0 && row.voteUrl.length > 0)
}

export function resolveVoteSitesForProfile(profile: ServerProfile): {
  siteId?: string
  serviceSite: string
  voteUrl: string
}[] {
  const sites = resolveUserVoteSitesForProfile(profile)
  if (profile.votingPlugin?.includeTestSite) {
    return [...sites, VOTING_PLUGIN_TEST_VOTE_SITE]
  }
  return sites
}

export function votingPluginHasEmitSites(profile: ServerProfile): boolean {
  if (resolveUserVoteSitesForProfile(profile).length > 0) return true
  return Boolean(profile.votingPlugin?.includeTestSite)
}

export function votingPluginVoteSitesError(profile: ServerProfile): string | null {
  if (!votingPluginHasEmitSites(profile)) {
    return 'VotingPlugin requires at least one vote site (add a site or enable Include test site)'
  }
  return null
}
