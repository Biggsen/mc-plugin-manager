import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import path from 'path'
import { describe, it, expect } from 'vitest'
import { mergeAAConfig } from './aaMerge'
import { rewardDisplayFromCeExecuteLine } from './shared/ceRewardTokens'
import {
  calculateTiers,
  HEARTS_TEMPLATE,
  NETHER_REGIONS_TEMPLATE,
  REGIONS_TEMPLATE,
  structureTypeToSingularTitle,
  structuresFoundTenDisplayNames,
  structuresFoundTierSpecs,
  VILLAGES_TEMPLATE,
} from './shared/milestoneTiers'

const yaml = require('yaml')

describe('calculateTiers', () => {
  it('67 villages', () => {
    expect(calculateTiers(VILLAGES_TEMPLATE, 67)).toEqual([
      1, 10, 20, 33, 40, 50, 60, 67,
    ])
  })

  it('63 villages (too-close rule drops 60)', () => {
    expect(calculateTiers(VILLAGES_TEMPLATE, 63)).toEqual([
      1, 10, 20, 31, 40, 50, 63,
    ])
  })

  it('33 regions', () => {
    expect(calculateTiers(REGIONS_TEMPLATE, 33)).toEqual([2, 16, 33])
  })

  it('5 villages (edge case)', () => {
    expect(calculateTiers(VILLAGES_TEMPLATE, 5)).toEqual([2, 5])
  })

  it('zero total returns empty array', () => {
    expect(calculateTiers(VILLAGES_TEMPLATE, 0)).toEqual([])
  })

  it('total 1 (hearts)', () => {
    expect(calculateTiers(HEARTS_TEMPLATE, 1)).toEqual([1])
  })

  it('half equals all (total 2)', () => {
    expect(calculateTiers(HEARTS_TEMPLATE, 2)).toEqual([1, 2])
  })

  it('nether half can round up', () => {
    expect(calculateTiers(NETHER_REGIONS_TEMPLATE, 9, {
      halfRounding: 'ceil',
      preserveFixedTiers: [1],
    })).toEqual([1, 5, 9])
  })
})

describe('structureTypeToSingularTitle', () => {
  it('title-cases segments', () => {
    expect(structureTypeToSingularTitle('ancient_city')).toBe('Ancient City')
    expect(structureTypeToSingularTitle('trail_ruins')).toBe('Trail Ruin')
    expect(structureTypeToSingularTitle('pillager_outpost')).toBe('Pillager Outpost')
  })
})

describe('rewardDisplayFromCeExecuteLine', () => {
  it('maps get_book_* to enchant labels with Roman levels', () => {
    expect(rewardDisplayFromCeExecuteLine('ce call get_book_respiration_3 player:PLAYER')).toBe('Respiration III')
    expect(rewardDisplayFromCeExecuteLine('ce call get_book_blast_protection_4 player:PLAYER')).toBe('Blast Protection IV')
    expect(rewardDisplayFromCeExecuteLine('ce call get_book_protection_4 player:PLAYER')).toBe('Protection IV')
  })

  it('maps get_book_* without a numeric level', () => {
    expect(rewardDisplayFromCeExecuteLine('ce call get_book_mending player:PLAYER')).toBe('Mending')
  })

  it('maps get_potion_*', () => {
    expect(rewardDisplayFromCeExecuteLine('ce call get_potion_fire_resistance_long player:PLAYER')).toBe(
      'Potion of Fire Resistance Long'
    )
    expect(rewardDisplayFromCeExecuteLine('ce call get_potion_fire_resistance player:PLAYER')).toBe(
      'Potion of Fire Resistance'
    )
    expect(rewardDisplayFromCeExecuteLine('ce call get_potion_fire_resistance_2 player:PLAYER')).toBe(
      '2 Potions of Fire Resistance'
    )
  })

  it('returns null for non-ce lines', () => {
    expect(rewardDisplayFromCeExecuteLine('acb PLAYER +10')).toBeNull()
  })
})

describe('structuresFoundTierSpecs', () => {
  it('total 140: half at 70 beats every-10; quarter at 35; three quarters at 105 beats ten', () => {
    const specs = structuresFoundTierSpecs(140)
    const byVal = Object.fromEntries(specs.map((s) => [s.value, s.source]))
    expect(byVal[35]).toBe('quarter')
    expect(byVal[70]).toBe('half')
    expect(byVal[105]).toBe('threeQuarter')
    expect(byVal[140]).toBe('all')
    expect(byVal[10]).toBe('ten')
    expect(byVal[130]).toBe('ten')
    expect(specs.length).toBe(16)
  })

  it('total 20: half at 10 replaces every-10 at 10; three quarters at 15', () => {
    const specs = structuresFoundTierSpecs(20)
    expect(specs.map((s) => [s.value, s.source])).toEqual([
      [5, 'quarter'],
      [10, 'half'],
      [15, 'threeQuarter'],
      [20, 'all'],
    ])
  })
})

describe('structuresFoundTenDisplayNames', () => {
  it('total 400: first segment uses Wanderer V then Scout IV; second starts Pathfinder I', () => {
    const d = structuresFoundTenDisplayNames(400)
    expect(d[10]).toBe('Structure Wanderer I')
    expect(d[50]).toBe('Structure Wanderer V')
    expect(d[60]).toBe('Structure Scout I')
    expect(d[90]).toBe('Structure Scout IV')
    expect(d[110]).toBe('Structure Pathfinder I')
    expect(d[190]).toBe('Structure Wayfarer IV')
    expect(d[210]).toBe('Structure Pioneer I')
    expect(d[290]).toBe('Structure Outrider IV')
    expect(d[310]).toBe('Structure Chronicler I')
    expect(d[390]).toBe('Structure Cartographer IV')
  })
})

describe('mergeAAConfig', () => {
  it('clears Commands and drops milestone categories', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'aa-merge-'))
    const configPath = path.join(dir, 'advancedachievements-config.yml')
    writeFileSync(
      configPath,
      [
        'Custom:',
        '  votes:',
        '    10:',
        '      Message: Voted 10 times for the server!',
        '      Name: customs_votes_10',
        '      DisplayName: Server fan',
        '      Type: normal',
        '  villages_discovered:',
        '    1:',
        '      Message: You discovered a village!',
        '      Name: villages_discovered_1',
        '      DisplayName: Village Wanderer',
        '      Type: normal',
        '  total_discovered: {}',
        '  structures_found:',
        '    10:',
        '      Message: You found 10 structures!',
        '      Name: structures_found_10',
        '      DisplayName: Structure Wanderer',
        '      Type: normal',
        '  ancient_cities_found:',
        '    2:',
        '      Message: All Ancient Cities Found!',
        '      Name: ancient_cities_found_2',
        '      DisplayName: Ancient City Legend',
        '      Type: normal',
        'Commands:',
        '  discoverAberuthven:',
        '    Goal: Discover Aberuthven Village',
        '    Message: You discovered the village of Aberuthven',
        '    Name: discover_aberuthven',
        '    DisplayName: Village Discovery',
        '    Type: normal',
        '',
      ].join('\n')
    )
    const parsed = yaml.parse(mergeAAConfig(configPath))
    expect(parsed.Custom.votes['10'].Name).toBe('customs_votes_10')
    expect(parsed.Custom.villages_discovered).toBeUndefined()
    expect(parsed.Custom.total_discovered).toBeUndefined()
    expect(parsed.Custom.structures_found).toBeUndefined()
    expect(parsed.Custom.ancient_cities_found).toBeUndefined()
    expect(parsed.Commands).toEqual({})
    rmSync(dir, { recursive: true, force: true })
  })
})
