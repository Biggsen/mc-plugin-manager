const yaml = require('yaml')

export interface VotingPluginVoteSiteInput {
  siteId?: string
  serviceSite: string
  voteUrl: string
}

/** Bundled test vote site for VotingPlugin dev / votifier testing. */
export const VOTING_PLUGIN_TEST_VOTE_SITE: VotingPluginVoteSiteInput = {
  siteId: 'test',
  serviceSite: 'test',
  voteUrl: 'VoteURL',
}

export const VOTING_PLUGIN_TEST_SITE_KEY = 'test'

/** Normalize a user-provided VoteSites.yml key (spaces/dots → underscores). */
export function normalizeVoteSiteId(siteId: string): string {
  return siteId
    .trim()
    .replace(/\s+/g, '_')
    .replace(/\./g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

/** Legacy fallback when siteId is missing on stored profiles. */
export function voteSiteKeyFromServiceSite(serviceSite: string): string {
  return serviceSite
    .trim()
    .toLowerCase()
    .replace(/[.\-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

export function resolveVoteSiteKey(site: VotingPluginVoteSiteInput): string {
  const explicit = site.siteId?.trim()
  if (explicit) return normalizeVoteSiteId(explicit)
  return voteSiteKeyFromServiceSite(site.serviceSite)
}

export function uniqueVoteSiteKeys(sites: VotingPluginVoteSiteInput[]): string[] {
  const used = new Set<string>()
  const keys: string[] = []
  for (const site of sites) {
    const base = resolveVoteSiteKey(site)
    if (!base) continue
    let candidate = base
    let n = 2
    while (used.has(candidate)) {
      candidate = `${base}_${n++}`
    }
    used.add(candidate)
    keys.push(candidate)
  }
  return keys
}

function buildVoteSiteBlock(serviceSite: string, voteUrl: string): Record<string, unknown> {
  return {
    Enabled: true,
    ServiceSite: serviceSite.trim(),
    VoteURL: voteUrl.trim(),
    VoteDelay: '24h',
    DisplayItem: {
      Material: 'STONE',
      Amount: 1,
    },
  }
}

export function generateVoteSitesYaml(
  sites: VotingPluginVoteSiteInput[],
  header: string,
  footer: string,
  options?: { includeTestSite?: boolean }
): string {
  const voteSites: Record<string, Record<string, unknown>> = {}
  const keys = uniqueVoteSiteKeys(sites)
  const usedKeys = new Set<string>()
  let keyIndex = 0
  for (const site of sites) {
    const serviceSite = site.serviceSite.trim()
    const voteUrl = site.voteUrl.trim()
    if (!serviceSite || !voteUrl) continue
    const key = keys[keyIndex++]
    if (!key) continue
    usedKeys.add(key)
    voteSites[key] = buildVoteSiteBlock(serviceSite, voteUrl)
  }

  if (options?.includeTestSite) {
    let testKey = VOTING_PLUGIN_TEST_SITE_KEY
    if (usedKeys.has(testKey)) {
      let n = 2
      while (usedKeys.has(`${VOTING_PLUGIN_TEST_SITE_KEY}_${n}`)) n++
      testKey = `${VOTING_PLUGIN_TEST_SITE_KEY}_${n}`
    }
    usedKeys.add(testKey)
    voteSites[testKey] = buildVoteSiteBlock(
      VOTING_PLUGIN_TEST_VOTE_SITE.serviceSite,
      VOTING_PLUGIN_TEST_VOTE_SITE.voteUrl
    )
  }

  const sitesYaml = yaml.stringify({ VoteSites: voteSites }, { lineWidth: 0 }).trimEnd()
  const headerBlock = header.trimEnd()
  const footerBlock = footer.trimStart()
  return `${headerBlock}\n\n${sitesYaml}\n\n${footerBlock}\n`
}
