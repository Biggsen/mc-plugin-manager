import { describe, it, expect } from 'vitest'
import {
  generateVoteSitesYaml,
  normalizeVoteSiteId,
  voteSiteKeyFromServiceSite,
  uniqueVoteSiteKeys,
  resolveVoteSiteKey,
} from './voteSitesGenerator'

describe('normalizeVoteSiteId', () => {
  it('replaces spaces and dots with underscores', () => {
    expect(normalizeVoteSiteId('Planet Minecraft.com')).toBe('Planet_Minecraft_com')
  })

  it('preserves user casing', () => {
    expect(normalizeVoteSiteId('ExampleVoteSite')).toBe('ExampleVoteSite')
  })
})

describe('resolveVoteSiteKey', () => {
  it('prefers explicit siteId over service site', () => {
    expect(
      resolveVoteSiteKey({
        siteId: 'minecraft_mp',
        serviceSite: 'minecraft-mp.com',
        voteUrl: 'https://example/vote',
      })
    ).toBe('minecraft_mp')
  })

  it('falls back to service site when siteId is missing', () => {
    expect(
      resolveVoteSiteKey({
        serviceSite: 'minecraft-mp.com',
        voteUrl: 'https://example/vote',
      })
    ).toBe('minecraft_mp_com')
  })
})

describe('voteSiteKeyFromServiceSite', () => {
  it('normalizes minecraft-mp.com to minecraft_mp_com', () => {
    expect(voteSiteKeyFromServiceSite('minecraft-mp.com')).toBe('minecraft_mp_com')
  })

  it('deduplicates colliding keys', () => {
    const keys = uniqueVoteSiteKeys([
      { siteId: 'a_b', serviceSite: 'a.b', voteUrl: 'https://x/1' },
      { siteId: 'a_b', serviceSite: 'a-b', voteUrl: 'https://x/2' },
    ])
    expect(keys).toEqual(['a_b', 'a_b_2'])
  })
})

describe('generateVoteSitesYaml', () => {
  it('emits static defaults and dynamic service fields', () => {
    const yaml = generateVoteSitesYaml(
      [
        {
          siteId: 'minecraft_mp',
          serviceSite: 'minecraft-mp.com',
          voteUrl: 'https://minecraft-mp.com/server/348141/vote/',
        },
      ],
      '# header',
      'EverySiteReward:\n  Commands:\n  - vote_reward %player%'
    )
    expect(yaml).toContain('# header')
    expect(yaml).toContain('minecraft_mp:')
    expect(yaml).not.toContain('minecraft_mp_com:')
    expect(yaml).toContain('ServiceSite: minecraft-mp.com')
    expect(yaml).toContain('VoteURL: https://minecraft-mp.com/server/348141/vote/')
    expect(yaml).toContain('VoteDelay: 24h')
    expect(yaml).toContain('Material: STONE')
    expect(yaml).toContain('EverySiteReward:')
  })

  it('includes test site when requested', () => {
    const yaml = generateVoteSitesYaml([], '# header', 'EverySiteReward: {}', { includeTestSite: true })
    expect(yaml).toContain('test:')
    expect(yaml).toContain('ServiceSite: test')
    expect(yaml).toContain('VoteURL: VoteURL')
  })
})
