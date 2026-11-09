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
    const owned = generateOwnedTABSections([], 'Srv', '')
    const footer = owned.headerFooter.footer.join('\n')
    expect(footer).not.toContain('Discord')
  })

  it('includes Discord footer line when invite is set', () => {
    const owned = generateOwnedTABSections([], 'Srv', 'https://discord.gg/x')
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
      overworldSouls: 0,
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

describe('location scoreboard', () => {
  const lines = [
    '%animation:MyAnimation1%',
    '&eRegion&7:||%exploration_current_region%',
    '%condition:village-label%||%condition:village-line%',
    '%condition:structure-label%||%condition:structure-line%',
    ' ',
    '&2🧭 %player_direction%||&7%player_x% %player_y% %player_z%',
    '%animation:MyAnimation1%',
  ]

  it('uses one board for the overworld and the nether', () => {
    const regions = [
      region('region'),
      region('village'),
      region('heart'),
      region('region', 'nether'),
      {
        world: 'overworld' as const,
        id: 'nerve_of_a',
        kind: 'nerve' as const,
        discover: { method: 'on_enter' as const, recipeId: 'nerve' as const },
      },
    ]
    const owned = generateOwnedTABSections(regions, 'Srv')
    expect(Object.keys(owned.scoreboards)).toEqual(['main'])
    const board = owned.scoreboards.main
    expect(board['display-condition']).toBe(
      '%player-version-id%>=765;%bedrock%=false;%condition:location-worlds%=true'
    )
    expect(board['display-condition']).not.toContain('|')
    expect(owned.topExplorersConditions['location-worlds']).toEqual({
      conditions: ['%world%=world', '%world%=world_nether'],
      type: 'OR',
      true: 'true',
      false: 'false',
    })
    expect(board.lines).toEqual(lines)
    expect(lines.some((l) => l.includes('explorationcore_') || l.includes('Nether Total'))).toBe(false)
    expect(owned.scoreboards['main-overworld']).toBeUndefined()
    expect(owned.scoreboards['main-nether']).toBeUndefined()
    expect(owned.scoreboards['structures-overworld']).toBeUndefined()
    expect(owned.topExplorersConditions['top-explorer-1'].true).toContain(
      '{explorationcore_total_available}'
    )
    expect(owned.topExplorersConditions['top-explorer-5'].true).toBe(
      '5. %ajlb_lb_explorationcore_total_discovered_5_alltime_name% - %math_0_round({ajlb_lb_explorationcore_total_discovered_5_alltime_value}/{explorationcore_total_available}*100,0)%%'
    )
    expect(String(owned.topExplorersConditions['top-explorer-1'].true)).not.toMatch(/\/\d+\*/)
    expect(owned.topExplorersConditions['village-label']).toEqual({
      conditions: ['%world%=world', '%exploration_current_village%!=-', '%exploration_current_village%!='],
      type: 'AND',
      true: '&eVillage&7:',
      false: '',
    })
    expect(owned.topExplorersConditions['village-line']).toEqual({
      conditions: ['%world%=world', '%exploration_current_village%!=-', '%exploration_current_village%!='],
      type: 'AND',
      true: '&f%exploration_current_village%',
      false: '',
    })
    expect(owned.topExplorersConditions['structure-label']).toEqual({
      conditions: [
        '%world%=world',
        '%exploration_current_structure%!=-',
        '%exploration_current_structure%!=',
      ],
      type: 'AND',
      true: '&eStructure&7:',
      false: '',
    })
    expect(owned.topExplorersConditions['structure-line']).toEqual({
      conditions: [
        '%world%=world',
        '%exploration_current_structure%!=-',
        '%exploration_current_structure%!=',
      ],
      type: 'AND',
      true: '&f%exploration_current_structure%',
      false: '',
    })
  })
})

describe('structures TAB section', () => {
  it('shows the current structure placeholder and does not emit a structures board', () => {
    const regions = [
      {
        world: 'overworld' as const,
        id: 'inner_core',
        kind: 'structure' as const,
        structureType: 'ancient_city',
        discover: { method: 'on_enter' as const, recipeId: 'none' as const },
      },
    ]
    const owned = generateOwnedTABSections(regions, 'Srv')
    expect(owned.scoreboards['structures-overworld']).toBeUndefined()
    const mainLines = owned.scoreboards.main.lines as string[]
    expect(mainLines).toContain('%condition:structure-label%||%condition:structure-line%')
    expect(owned.topExplorersConditions['structure-line'].true).toBe(
      '&f%exploration_current_structure%'
    )
    expect(mainLines.some((l) => l.includes('Structures') || l.includes('explorationcore_'))).toBe(false)
    expect(mainLines.some((l) => l.includes('region-name') || l.includes('structure-name'))).toBe(false)
    expect(mainLines[mainLines.length - 1]).toBe('%animation:MyAnimation1%')
    expect(mainLines.some((l) => l.includes('/exploration'))).toBe(false)
    expect(owned).not.toHaveProperty('structureConditions')
    expect(owned).not.toHaveProperty('regionNameDifficultyConditions')
  })
})
