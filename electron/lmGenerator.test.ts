import { describe, it, expect } from 'vitest'
import { generateOwnedLMRules } from './lmGenerator'

import type { RegionRecord } from './types'

function region(
  id: string,
  kind: 'region' | 'village' | 'heart' | 'nerve' | 'soul' | 'water',
  world: 'overworld' | 'nether' | 'end' = 'overworld'
): RegionRecord {
  const recipeId =
    kind === 'village'
      ? 'village'
      : kind === 'heart'
        ? world === 'nether'
          ? 'nether_heart'
          : 'heart'
        : kind === 'nerve'
          ? 'nerve'
          : kind === 'soul'
            ? 'soul'
        : kind === 'water'
          ? 'none'
          : world === 'nether'
            ? 'nether_region'
            : 'region'
  const method: RegionRecord['discover']['method'] = kind === 'water' ? 'passive' : 'on_enter'
  return {
    world,
    id,
    kind,
    discover: { method, recipeId: recipeId as RegionRecord['discover']['recipeId'] },
  }
}

describe('generateOwnedLMRules', () => {
  it('empty regions returns no villages rule and empty regionBandRules', () => {
    const result = generateOwnedLMRules([])
    expect(result.villagesRule).toBeUndefined()
    expect(result.regionBandRules).toEqual([])
  })

  it('villages only creates villages rule with default strategy', () => {
    const regions: RegionRecord[] = [
      region('oak_village', 'village'),
      region('birch_village', 'village'),
    ]
    const result = generateOwnedLMRules(regions)
    expect(result.villagesRule).toBeDefined()
    expect(result.villagesRule!['custom-rule']).toContain('Villages')
    expect(result.villagesRule!['use-preset']).toBe('lvlstrategy-easy')
    expect(result.villagesRule!.conditions['worldguard-regions']).toEqual(['birch_village', 'oak_village'])
    expect(result.regionBandRules).toEqual([])
  })

  it('villages rule uses villageBandStrategy from meta', () => {
    const regions: RegionRecord[] = [region('oak_village', 'village')]
    const result = generateOwnedLMRules(regions, { villageBandStrategy: 'hard' })
    expect(result.villagesRule!['use-preset']).toBe('lvlstrategy-hard')
    expect(result.villagesRule!['custom-rule']).toContain('Hard')
  })

  it('region, heart, and nerve create region-band rules with overworld world name', () => {
    const regions: RegionRecord[] = [
      region('desert_ruins', 'region'),
      region('heart_of_monkvos', 'heart'),
      region('nerve_of_monkvos', 'nerve'),
    ]
    const result = generateOwnedLMRules(regions)
    expect(result.villagesRule).toBeUndefined()
    expect(result.regionBandRules).toHaveLength(3)
    const desert = result.regionBandRules.find((r) => r.conditions['worldguard-regions'] === 'desert_ruins')
    const heart = result.regionBandRules.find((r) => r.conditions['worldguard-regions'] === 'heart_of_monkvos')
    const nerve = result.regionBandRules.find((r) => r.conditions['worldguard-regions'] === 'nerve_of_monkvos')
    expect(desert?.conditions.worlds).toBe('world')
    expect(desert?.['use-preset']).toBe('lvlstrategy-normal')
    expect(heart).toBeDefined()
    expect(nerve).toBeDefined()
  })

  it('a soul gets the same default band lookup as a nerve', () => {
    const regions: RegionRecord[] = [region('soul_of_monkvos', 'soul')]
    const result = generateOwnedLMRules(regions, { regionBands: { soul_of_monkvos: 'hard' } })
    expect(result.regionBandRules).toHaveLength(1)
    expect(result.regionBandRules[0]?.conditions['worldguard-regions']).toBe('soul_of_monkvos')
    expect(result.regionBandRules[0]?.['use-preset']).toBe('lvlstrategy-hard')
  })

  it('nether region has world_nether', () => {
    const regions: RegionRecord[] = [region('nether_fortress', 'region', 'nether')]
    const result = generateOwnedLMRules(regions)
    expect(result.regionBandRules).toHaveLength(1)
    expect(result.regionBandRules[0].conditions.worlds).toBe('world_nether')
  })

  it('regionBands sets difficulty per region', () => {
    const regions: RegionRecord[] = [
      region('desert_ruins', 'region'),
      region('ice_cave', 'region'),
    ]
    const result = generateOwnedLMRules(regions, {
      regionBands: { desert_ruins: 'severe', ice_cave: 'easy' },
    })
    const desert = result.regionBandRules.find((r) => r.conditions['worldguard-regions'] === 'desert_ruins')
    const ice = result.regionBandRules.find((r) => r.conditions['worldguard-regions'] === 'ice_cave')
    expect(desert?.['use-preset']).toBe('lvlstrategy-severe')
    expect(ice?.['use-preset']).toBe('lvlstrategy-easy')
  })

  it('water regions get region-band rules from regionBands', () => {
    const regions: RegionRecord[] = [region('cold_sea', 'water')]
    const result = generateOwnedLMRules(regions, {
      regionBands: { cold_sea: 'deadly' },
    })
    expect(result.regionBandRules).toHaveLength(1)
    const rule = result.regionBandRules[0]
    expect(rule.conditions['worldguard-regions']).toBe('cold_sea')
    expect(rule['use-preset']).toBe('lvlstrategy-deadly')
    expect(rule.conditions.worlds).toBe('world')
  })

  it('regionBandRules are sorted by custom-rule name', () => {
    const regions: RegionRecord[] = [
      region('z_final', 'region'),
      region('a_first', 'region'),
    ]
    const result = generateOwnedLMRules(regions)
    expect(result.regionBandRules[0]['custom-rule']).toMatch(/A First/)
    expect(result.regionBandRules[1]['custom-rule']).toMatch(/Z Final/)
  })
})
