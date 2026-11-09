import { describe, it, expect } from 'vitest'
import {
  tallyRegions,
  computeRegionCounts,
  computeRegionStats,
  computeRegionDisplayStats,
  countRegionsByKind,
} from './regionCounts'
import type { RegionRecord } from '../types'

function region(
  kind: RegionRecord['kind'],
  world: RegionRecord['world'] = 'overworld',
  method: RegionRecord['discover']['method'] = 'on_enter'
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
            : kind === 'region'
            ? world === 'nether'
              ? 'nether_region'
              : 'region'
            : 'none'
  return {
    world,
    id: 'test',
    kind,
    discover: { method, recipeId: recipeId as RegionRecord['discover']['recipeId'] },
  }
}

describe('computeRegionCounts', () => {
  it('empty regions returns all zeros', () => {
    expect(computeRegionCounts([])).toEqual({
      overworldRegions: 0,
      overworldHearts: 0,
      overworldNerves: 0,
      overworldSouls: 0,
      netherRegions: 0,
      netherHearts: 0,
      villages: 0,
      total: 0,
    })
  })

  it('adds on_enter water to the exploration total and leaves land regions unchanged', () => {
    const water: RegionRecord = {
      world: 'overworld',
      id: 'cold_sea',
      kind: 'water',
      discover: { method: 'on_enter', recipeId: 'none' },
    }
    const passiveWater: RegionRecord = {
      world: 'overworld',
      id: 'quiet_lake',
      kind: 'water',
      discover: { method: 'passive', recipeId: 'none' },
    }
    const passiveRegion: RegionRecord = {
      world: 'overworld',
      id: 'weird',
      kind: 'region',
      discover: { method: 'passive', recipeId: 'region' },
    }
    const counts = computeRegionCounts([region('region'), water, passiveWater, passiveRegion])
    expect(counts.overworldRegions).toBe(1)
    expect(counts.total).toBe(2)
    const byKind = countRegionsByKind([region('region'), water])
    expect(byKind.regions).toBe(1)
    expect(byKind.water).toBe(1)
  })

  it('counts an enabled overworld soul toward its own total and the exploration total', () => {
    const counts = computeRegionCounts([
      region('soul'),
      region('soul', 'overworld', 'disabled'),
      region('region'),
    ])
    expect(counts.overworldSouls).toBe(1)
    expect(counts.total).toBe(2)
  })
})

describe('countRegionsByKind', () => {
  it('matches overworld/nether split used by AA custom tiers', () => {
    const regions: RegionRecord[] = [
      region('village'),
      region('region'),
      region('heart'),
      region('nerve'),
      region('soul'),
      region('region', 'nether'),
      region('heart', 'nether'),
    ]
    expect(countRegionsByKind(regions)).toEqual({
      villages: 1,
      regions: 1,
      water: 0,
      hearts: 1,
      nerves: 1,
      souls: 1,
      netherRegions: 1,
      netherHearts: 1,
    })
  })
})

describe('computeRegionStats vs computeRegionDisplayStats', () => {
  it('build report counts all regions; display total excludes system and water', () => {
    const regions: RegionRecord[] = [
      region('region'),
      region('system', 'overworld', 'disabled'),
      {
        world: 'overworld',
        id: 'lake',
        kind: 'water',
        discover: { method: 'passive', recipeId: 'none' },
      },
    ]
    const stats = computeRegionStats(regions)
    const display = computeRegionDisplayStats(regions)
    expect(stats.overworld).toBe(3)
    expect(stats.water).toBe(1)
    expect(display.overworldWater).toBe(1)
    expect(display.totalRegions).toBe(1)
  })
})

describe('tallyRegions structure breakdown', () => {
  it('sorts structure types alphabetically per world', () => {
    const mk = (structureType: string): RegionRecord => ({
      world: 'overworld',
      id: structureType,
      kind: 'structure',
      structureType,
      discover: { method: 'on_enter', recipeId: 'none' },
    })
    const tally = tallyRegions([mk('trail_ruins'), mk('ancient_city'), mk('ancient_city')])
    expect(tally.structureByTypeOverworld.get('ancient_city')).toBe(2)
    expect(computeRegionDisplayStats([mk('trail_ruins'), mk('ancient_city'), mk('ancient_city')]).structureTypesOverworld).toEqual([
      { structureType: 'ancient_city', count: 2 },
      { structureType: 'trail_ruins', count: 1 },
    ])
  })
})
