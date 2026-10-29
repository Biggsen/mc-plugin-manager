import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'

const yaml = require('yaml')

import type { MilestoneCategory, MilestoneRow } from './shared/milestoneTiers'
import { renderExplorationMilestonesYaml, renderMilestonesDocument } from './milestonesYaml'
import type { RegionRecord } from './types'

function row(partial: Partial<MilestoneRow> & Pick<MilestoneRow, 'id' | 'fallbackReward'>): MilestoneRow {
  return {
    category: 'villages_discovered',
    threshold: 10,
    displayName: 'Village Scout',
    message: 'You discovered 10 villages!',
    role: 'middle',
    kind: 'exploration',
    ...partial,
  }
}

function render(rows: MilestoneRow[], slots?: MilestoneCategory['rows'] extends never ? never : undefined) {
  void slots
  const categories: MilestoneCategory[] = [{ key: 'villages_discovered', rows }]
  return renderExplorationMilestonesYaml(categories, 'Charidh')
}

describe('ExplorationCore milestone items', () => {
  it('expands books, potion variants, and keeps shorthand stacks', () => {
    const rendered = render([
      row({
        id: 'villages_discovered_10',
        fallbackReward: {
          experience: 100,
          claimblocks: 25,
          execute: [],
          items: [
            'diamond 8',
            'enchanted_book_protection_4 2',
            'potion_of_night_vision_extended 3',
            'potion_of_healing_2 1',
            'splash_potion_of_weakness_1 1',
            'lingering_potion_of_the_turtle_master_2 4',
            'potion_of_wind_charging_1 1',
            'potion_of_infestation_1 1',
            'potion_of_weakness 2',
            'water_bottle 1',
          ],
        },
      }),
    ])
    const parsed = yaml.parse(rendered.yaml)
    const items = parsed.milestones.villages_discovered[0].rewards.items
    expect(items).toEqual([
      'diamond 8',
      { material: 'enchanted_book', amount: 2, enchantments: { protection: 4 } },
      { material: 'potion', amount: 3, 'potion-type': 'long_night_vision' },
      { material: 'potion', amount: 1, 'potion-type': 'strong_healing' },
      { material: 'splash_potion', amount: 1, 'potion-type': 'weakness' },
      { material: 'lingering_potion', amount: 4, 'potion-type': 'strong_turtle_master' },
      { material: 'potion', amount: 1, 'potion-type': 'wind_charged' },
      { material: 'potion', amount: 1, 'potion-type': 'infested' },
      { material: 'potion', amount: 2, 'potion-type': 'weakness' },
      'water_bottle 1',
    ])
    expect(parsed.milestones.villages_discovered[0].rewards.xp).toBe(100)
    expect(parsed.milestones.villages_discovered[0].rewards.claimblocks).toBe(25)
    expect(rendered.yaml).not.toContain('ce call')
    expect(rendered.yaml).not.toContain('Type:')
    expect(rendered.warnings).toEqual([])
  })

  it('omits unrecognised special item ids and reports them', () => {
    const rendered = render([
      row({
        id: 'villages_discovered_1',
        threshold: 1,
        fallbackReward: {
          execute: [],
          items: ['awkward_potion 1', 'enchanted_book_bogus 1', 'mundane_potion 1', 'thick_potion 1', 'emerald 4'],
        },
      }),
    ])
    const parsed = yaml.parse(rendered.yaml)
    expect(parsed.milestones.villages_discovered[0].rewards.items).toEqual(['emerald 4'])
    expect(rendered.warnings.map((line) => line.replace(/^Milestones: omitted unrecognised item "|" on villages_discovered_1$/g, ''))).toEqual([
      'awkward_potion',
      'enchanted_book_bogus',
      'mundane_potion',
      'thick_potion',
    ])
    expect(rendered.yaml).not.toContain('awkward_potion')
    expect(rendered.yaml).not.toContain('enchanted_book_bogus')
  })

  it('reports a CE book or potion command that has no matching item and does not convert it', () => {
    const missing = render([
      row({
        id: 'villages_discovered_10',
        fallbackReward: {
          experience: 50,
          execute: [
            'ce call get_book_protection_4 player:PLAYER',
            'ce call get_potion_fire_resistance_long player:PLAYER',
          ],
          items: ['diamond 1'],
        },
      }),
    ])
    expect(missing.missingCeRewards).toEqual([
      'Milestones: villages_discovered_10 is missing an item for get_book_protection_4',
      'Milestones: villages_discovered_10 is missing an item for get_potion_fire_resistance_long',
    ])
    expect(missing.yaml).not.toContain('get_book_')
    expect(missing.yaml).not.toContain('get_potion_')
    expect(yaml.parse(missing.yaml).milestones.villages_discovered[0].rewards.items).toEqual(['diamond 1'])

    const covered = render([
      row({
        id: 'villages_discovered_10',
        fallbackReward: {
          execute: [
            'ce call get_book_protection_4 player:PLAYER',
            'ce call get_potion_fire_resistance_2 player:PLAYER',
          ],
          items: ['enchanted_book_protection_4 1', 'potion_of_fire_resistance_1 2'],
        },
      }),
    ])
    expect(covered.missingCeRewards).toEqual([])
    const coveredItems = yaml.parse(covered.yaml).milestones.villages_discovered[0].rewards.items
    expect(coveredItems).toEqual([
      { material: 'enchanted_book', amount: 1, enchantments: { protection: 4 } },
      { material: 'potion', amount: 2, 'potion-type': 'fire_resistance' },
    ])
  })

  it('writes promotion and broadcast with {player} and no rewards block', () => {
    const categories: MilestoneCategory[] = [
      {
        key: 'total_discovered',
        rows: [
          row({
            category: 'total_discovered',
            id: 'total_discovered_10',
            threshold: 17,
            displayName: 'Wanderer',
            message: '10% of Charidh explored!',
            kind: 'total',
            broadcast: '§6{player}§7 has become a §6WANDERER§7!',
            promotionCommand: 'lp user {player} promote explorer',
            fallbackReward: { execute: [] },
          }),
        ],
      },
    ]
    const rendered = renderExplorationMilestonesYaml(categories, 'Charidh')
    const parsed = yaml.parse(rendered.yaml)
    const milestone = parsed.milestones.total_discovered[0]
    expect(milestone.rewards).toBeUndefined()
    expect(milestone.promotion.command).toBe('lp user {player} promote explorer')
    expect(milestone.broadcast).toBe('§6{player}§7 has become a §6WANDERER§7!')
    expect(rendered.yaml).not.toContain('PLAYER')
  })

  it('uses library items for a named slot and keeps the legend broadcast', () => {
    const categories: MilestoneCategory[] = [
      {
        key: 'villages_discovered',
        rows: [
          row({
            id: 'villages_discovered_56',
            threshold: 56,
            displayName: 'Village Legend',
            message: 'You discovered all the villages!',
            role: 'all',
            librarySlot: 'all',
            broadcast: '§6{player}§7 has become a §6VILLAGE LEGEND§7!',
            fallbackReward: {
              experience: 1,
              execute: ['ce call get_book_fortune_3 player:PLAYER'],
              items: ['dirt 1'],
            },
          }),
        ],
      },
    ]
    const rendered = renderExplorationMilestonesYaml(categories, 'Charidh', {
      villages_discovered: {
        all: {
          experience: 300,
          items: ['diamond 24', 'enchanted_book_mending_1 1'],
          command: {
            execute: [
              'ce call get_book_mending player:PLAYER',
              'say §6PLAYER§7 has become a §6VILLAGE LEGEND§7!',
            ],
          },
        },
      },
    })
    const milestone = yaml.parse(rendered.yaml).milestones.villages_discovered[0]
    expect(milestone.rewards.xp).toBe(300)
    expect(milestone.rewards.items).toEqual([
      'diamond 24',
      { material: 'enchanted_book', amount: 1, enchantments: { mending: 1 } },
    ])
    expect(milestone.broadcast).toBe('§6{player}§7 has become a §6VILLAGE LEGEND§7!')
    expect(rendered.missingCeRewards).toEqual([])
    expect(rendered.yaml).not.toContain('dirt')
    expect(rendered.yaml).not.toContain('fortune')
  })
})

describe('milestone document from the shared tier rows', () => {
  it('covers category thresholds, structure families, and total-discovered promotion', () => {
    const regions: RegionRecord[] = [
      { world: 'overworld', id: 'nerve_of_a', kind: 'nerve', discover: { method: 'on_enter', recipeId: 'nerve' } },
      { world: 'overworld', id: 'nerve_of_b', kind: 'nerve', discover: { method: 'on_enter', recipeId: 'nerve' } },
      { world: 'overworld', id: 'nerve_of_c', kind: 'nerve', discover: { method: 'on_enter', recipeId: 'nerve' } },
      {
        world: 'overworld',
        id: 'city',
        kind: 'structure',
        structureType: 'ancient_city',
        discover: { method: 'on_enter', recipeId: 'none' },
      },
    ]
    const rendered = renderMilestonesDocument({
      regions,
      serverName: 'Charidh',
      structureFamilies: { ancient_city: { label: 'Ancient Cities', counter: 'ancient_cities_found' } },
      templateConfig: {
        Custom: {
          nerves_discovered: {
            1: { Message: 'One Nerve', DisplayName: 'Nerve Wanderer', Type: 'normal', Reward: { Experience: 10, Item: 'diamond 1' } },
            _all: {
              Message: 'All Nerves',
              DisplayName: 'Nerve Legend',
              Type: 'rare',
              Reward: { Experience: 80, Item: ['emerald 2'] },
            },
          },
          total_discovered: {},
          structures_found: {
            10: { Message: 'ten', DisplayName: 'Structure Wanderer', Type: 'normal' },
            _all: { Message: 'all', DisplayName: 'Structure Legend', Type: 'rare' },
          },
        },
      },
    })
    const parsed = yaml.parse(rendered.yaml)
    expect(Object.keys(parsed.milestones)).toEqual([
      'nerves_discovered',
      'total_discovered',
      'structures_found',
      'ancient_cities_found',
    ])
    expect(parsed.milestones.nerves_discovered.map((entry: { threshold: number }) => entry.threshold)).toEqual([1, 3])
    expect(parsed.milestones.nerves_discovered[1].message).toBe('You discovered all the Nerves of regions!')
    expect(parsed.milestones.nerves_discovered[1].broadcast).toContain('{player}')
    expect(parsed.milestones.nerves_discovered[1].rewards).toEqual({ xp: 80, items: ['emerald 2'] })
    expect(parsed.milestones.total_discovered[0].promotion.command).toBe('lp user {player} promote explorer')
    expect(parsed.milestones.structures_found.map((entry: { id: string }) => entry.id)).toEqual(['structures_found_1'])
    expect(parsed.milestones.structures_found[0]['display-name']).toBe('Structure Legend')
    expect(parsed.milestones.structures_found[0].rewards).toEqual({ claimblocks: 500 })
    expect(parsed.milestones.ancient_cities_found[0].id).toBe('ancient_cities_found_1')
    expect(parsed.milestones.ancient_cities_found[0].rewards.xp).toBe(Math.round(250 * 3.5 * Math.sqrt(1)))
    expect(rendered.yaml).not.toContain('PLAYER')
  })
})

const CHARIDH_PROFILE_ID = '36318e02-e3fd-47ee-a0b9-731957ee062f'
const ENGINE_TITLE_IDS = new Set(['nether_regions_discovered_4', 'nether_hearts_discovered_4'])

function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, current) => {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return current
    const sorted: Record<string, unknown> = {}
    for (const key of Object.keys(current).sort()) sorted[key] = current[key]
    return sorted
  })
}

describe('Charidh milestones', () => {
  it('matches the hand-written file when the local Exploration Milestones profile is present', () => {
    const appData = process.env.APPDATA
    if (!appData) return
    const profilePath = path.join(
      appData,
      'mc-plugin-manager',
      'mc-plugin-manager-data',
      'servers',
      'charidh-v2-8d9de03b',
      'profile.json'
    )
    const libraryPath = path.join(
      appData,
      'mc-plugin-manager',
      'mc-plugin-manager-data',
      'milestone-rewards-library.json'
    )
    const handPath = path.join(
      appData,
      'mc-server-manager',
      'data',
      'runs',
      'workspaces',
      'charidh-next-26-2',
      'plugins',
      'ExplorationCore',
      'milestones.yml'
    )
    if (!existsSync(profilePath) || !existsSync(libraryPath) || !existsSync(handPath)) return

    const profile = JSON.parse(readFileSync(profilePath, 'utf8'))
    if (profile.milestoneRewards?.libraryProfileId !== CHARIDH_PROFILE_ID) return
    const library = JSON.parse(readFileSync(libraryPath, 'utf8'))
    const libraryProfile = (library.profiles ?? []).find(
      (entry: { id?: string }) => entry.id === CHARIDH_PROFILE_ID
    )
    if (!libraryProfile) return

    const templatePath = path.join(
      process.cwd(),
      'reference',
      'plugin config files',
      'to be bundled',
      'advancedachievements-config.yml'
    )
    const rendered = renderMilestonesDocument({
      regions: profile.regions ?? [],
      templateConfig: yaml.parse(readFileSync(templatePath, 'utf8')),
      structureFamilies: profile.regionsMeta?.structureFamilies,
      serverName: 'Charidh',
      slotsByCategory: libraryProfile.categories,
    })
    const generated = yaml.parse(rendered.yaml).milestones
    const hand = yaml.parse(readFileSync(handPath, 'utf8')).milestones
    const diffs: string[] = []
    const generatedKeys = Object.keys(generated)
    const handKeys = Object.keys(hand)
    if (stableJson(generatedKeys) !== stableJson(handKeys)) {
      diffs.push(`categories generated=${generatedKeys.join(',')} hand=${handKeys.join(',')}`)
    }
    const isBookOrPotion = (item: unknown) =>
      typeof item === 'object' &&
      item != null &&
      /^(enchanted_book|potion|splash_potion|lingering_potion)$/.test(
        String((item as { material?: string }).material)
      )
    for (const key of handKeys) {
      const left = generated[key] ?? []
      const right = hand[key] ?? []
      const count = Math.max(left.length, right.length)
      for (let i = 0; i < count; i++) {
        const a = left[i] ? { ...left[i] } : undefined
        const b = right[i] ? { ...right[i] } : undefined
        if (a && ENGINE_TITLE_IDS.has(a.id)) delete a['display-name']
        if (b && ENGINE_TITLE_IDS.has(b.id)) delete b['display-name']
        const aItems = a?.rewards?.items ?? []
        const bItems = b?.rewards?.items ?? []
        if (a?.rewards) a.rewards = { ...a.rewards }
        if (b?.rewards) b.rewards = { ...b.rewards }
        if (a?.rewards) delete a.rewards.items
        if (b?.rewards) delete b.rewards.items
        if (a?.rewards && Object.keys(a.rewards).length === 0) delete a.rewards
        if (b?.rewards && Object.keys(b.rewards).length === 0) delete b.rewards
        if (stableJson(a) !== stableJson(b)) {
          diffs.push(`${key}[${i}]\n  generated ${stableJson(a)}\n  hand      ${stableJson(b)}`)
          continue
        }
        const extraHand = bItems.filter(
          (item: unknown) => !aItems.some((other: unknown) => stableJson(other) === stableJson(item))
        )
        const extraGenerated = aItems.filter(
          (item: unknown) => !bItems.some((other: unknown) => stableJson(other) === stableJson(item))
        )
        if (extraGenerated.length > 0 || extraHand.some((item: unknown) => !isBookOrPotion(item))) {
          diffs.push(
            `${key}[${i}] items\n  generated ${stableJson(aItems)}\n  hand      ${stableJson(bItems)}`
          )
        } else if (extraHand.length > 0) {
          const id = left[i]?.id ?? right[i]?.id
          const reported = rendered.missingCeRewards.some((line) => line.includes(` ${id} `))
          if (!reported) {
            diffs.push(`${id} has a hand-only book or potion and no CE gap report`)
          }
        }
      }
    }
    expect(diffs, diffs.slice(0, 12).join('\n\n')).toEqual([])
    expect(rendered.yaml).toContain('# Charidh milestones. A player already past a threshold is not paid again.')
    expect(
      generated.nether_regions_discovered.find(
        (entry: { id: string }) => entry.id === 'nether_regions_discovered_4'
      )['display-name']
    ).toBe('Nether Trailblazer')
    expect(
      generated.nether_hearts_discovered.find(
        (entry: { id: string }) => entry.id === 'nether_hearts_discovered_4'
      )['display-name']
    ).toBe('Nether Heart Trailblazer')
  })
})

describe('serializer boundaries', () => {
  it('does not import the AACH generator, and AACH does not import the serializer', () => {
    const root = process.cwd()
    const serializer = readFileSync(path.join(root, 'electron/milestonesYaml.ts'), 'utf8')
    expect(serializer).not.toMatch(/aaGenerator|aaMerge|generateAACustom|aaCustomExploration|aaCustomStructures/)
    for (const file of [
      'electron/aaGenerator.ts',
      'electron/aaMerge.ts',
      'electron/aaCustomExploration.ts',
      'electron/aaCustomStructures.ts',
    ]) {
      const source = readFileSync(path.join(root, file), 'utf8')
      expect(source).not.toMatch(/milestonesYaml/)
    }
  })
})
