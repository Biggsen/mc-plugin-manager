import { describe, it, expect } from 'vitest'
import { computeRegionCounts, generateOwnedTABSections } from './tabGenerator'

function region(
  kind: 'system' | 'region' | 'village' | 'heart',
  world: 'overworld' | 'nether' = 'overworld',
  method: 'disabled' | 'on_enter' | 'first_join' = 'on_enter'
) {
  return {
    world,
    id: 'test',
    kind,
    discover: {
      method,
      recipeId: 'region' as const,
    },
  }
}

describe('generateOwnedTABSections footer discord line', () => {
  it('omits Discord footer line when invite is empty', () => {
    const owned = generateOwnedTABSections([], 'Srv', undefined, '')
    const footer = owned.headerFooter.footer.join('\n')
    expect(footer).not.toContain('Discord')
  })

  it('includes Discord footer line when invite is set', () => {
    const owned = generateOwnedTABSections([], 'Srv', undefined, 'https://discord.gg/x')
    expect(owned.headerFooter.footer.some((l) => l.includes('Discord'))).toBe(true)
  })
})

describe('computeRegionCounts', () => {
  it('empty regions returns all zeros', () => {
    const counts = computeRegionCounts([])
    expect(counts).toEqual({
      overworldRegions: 0,
      overworldHearts: 0,
      overworldNerves: 0,
      netherRegions: 0,
      netherHearts: 0,
      villages: 0,
      total: 0,
    })
  })

  it('mixed regions: 2 villages, 3 overworld regions, 1 heart, 1 nether region, 1 system', () => {
    const regions = [
      region('village'),
      region('village'),
      region('region'),
      region('region'),
      region('region'),
      region('heart'),
      region('region', 'nether'),
      region('system', 'overworld', 'disabled'),
    ]
    const counts = computeRegionCounts(regions)
    expect(counts.villages).toBe(2)
    expect(counts.overworldRegions).toBe(3)
    expect(counts.overworldHearts).toBe(1)
    expect(counts.netherRegions).toBe(1)
    expect(counts.netherHearts).toBe(0)
    expect(counts.total).toBe(7)
  })

  it('disabled region excluded from total', () => {
    const regions = [
      region('region', 'overworld', 'disabled'),
      region('village'),
    ]
    const counts = computeRegionCounts(regions)
    expect(counts.total).toBe(1)
    expect(counts.villages).toBe(1)
    expect(counts.overworldRegions).toBe(0)
  })
})

describe('location scoreboards', () => {
  it('keeps overworld to region, village, compass, and the exploration hint', () => {
    const regions = [
      region('region'),
      region('village'),
      region('heart'),
      {
        world: 'overworld' as const,
        id: 'nerve_of_a',
        kind: 'nerve' as const,
        discover: { method: 'on_enter' as const, recipeId: 'nerve' as const },
      },
    ]
    const owned = generateOwnedTABSections(regions, 'Srv')
    const lines = owned.scoreboards['main-overworld'].lines as string[]
    expect(lines).toEqual([
      '%animation:MyAnimation1%',
      '&eRegion&7:||%condition:region-name%',
      '&eVillage&7:||%condition:village-name%',
      ' ',
      '&2🧭 %player_direction%||&7%player_x% %player_y% %player_z%',
      '%animation:MyAnimation1%',
      '&7   /exploration',
    ])
    expect(lines.some((l) => l.includes('aach_custom_'))).toBe(false)
    expect(owned.scoreboards['structures-overworld']).toBeUndefined()
  })

  it('keeps nether to region, compass, and the exploration hint', () => {
    const regions = [region('region', 'nether'), region('heart', 'nether')]
    const owned = generateOwnedTABSections(regions, 'Srv')
    const lines = owned.scoreboards['main-nether'].lines as string[]
    expect(lines).toEqual([
      '%animation:MyAnimation1%',
      '&eRegion&7:||%condition:region-name%',
      ' ',
      '&2🧭 %player_direction%||&7%player_x% %player_y% %player_z%',
      '%animation:MyAnimation1%',
      '&7   /exploration',
    ])
    expect(lines.some((l) => l.includes('aach_custom_') || l.includes('Nether Total'))).toBe(false)
  })
})

describe('structures TAB section', () => {
  const families = {
    ancient_city: { label: 'Ancient Cities', counter: 'ancient_cities_found' },
  }

  it('keeps the village structure guard and does not emit a structures board', () => {
    const regions = [
      {
        world: 'overworld' as const,
        id: 'inner_core',
        kind: 'structure' as const,
        structureType: 'ancient_city',
        discover: { method: 'on_enter' as const, recipeId: 'none' as const },
      },
    ]
    const owned = generateOwnedTABSections(regions, 'Srv', undefined, '', families)
    expect(owned.scoreboards['structures-overworld']).toBeUndefined()
    const mainLines = owned.scoreboards['main-overworld'].lines as string[]
    expect(mainLines.some((l) => l.includes('Structures') || l.includes('aach_custom_'))).toBe(false)
    expect(mainLines[mainLines.length - 1]).toBe('&7   /exploration')
    const sn = owned.structureConditions?.['structure-name'] as Record<string, unknown>
    expect(sn?.type).toBe('OR')
    expect(sn?.conditions).toEqual(['%worldguard_region_name_1%=inner_core'])
    const vn = owned.structureConditions?.['village-name'] as Record<string, unknown>
    expect((vn?.conditions as string[]).includes('%condition:structure-name%=-')).toBe(true)
    expect(vn?.true).toBe('%condition:nerve-region%')
  })
})
