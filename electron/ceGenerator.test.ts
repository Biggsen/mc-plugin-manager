import fs from 'fs'
import os from 'os'
import path from 'path'
import { describe, it, expect } from 'vitest'
import {
  generateOwnedCEEvents,
  partitionOwnedCEEventsForFragments,
  buildCEConfigBundle,
} from './ceGenerator'

import type { RegionRecord, OnboardingConfig } from './types'

function region(
  id: string,
  kind: 'system' | 'region' | 'village' | 'heart' | 'nerve' | 'soul',
  world: 'overworld' | 'nether' = 'overworld',
  method: 'disabled' | 'on_enter' | 'first_join' = 'on_enter',
  overrides: Partial<RegionRecord> = {}
): RegionRecord {
  const recipeId =
    kind === 'village'
      ? 'region'
      : kind === 'heart'
        ? world === 'nether'
          ? 'nether_heart'
          : 'heart'
        : kind === 'nerve'
          ? 'nerve'
          : kind === 'soul'
            ? 'soul'
            : world === 'nether'
            ? 'nether_region'
            : 'region'
  return {
    world,
    id,
    kind,
    discover: { method, recipeId: recipeId as RegionRecord['discover']['recipeId'] },
    ...overrides,
  }
}

const onboarding: OnboardingConfig = {
  startRegionId: 'cherrybrook',
  teleport: { world: 'world', x: 100, y: 64, z: 200 },
}

describe('generateOwnedCEEvents', () => {
  it('includes first_join, join_log, leave_log, region heart and nerve lodestone tips', () => {
    const regions: RegionRecord[] = [region('cherrybrook', 'region', 'overworld', 'first_join')]
    const events = generateOwnedCEEvents(regions, onboarding)
    expect(events.first_join).toBeDefined()
    expect(events.first_join?.type).toBe('player_join')
    expect(events.first_join?.one_time).toBe(true)
    expect(events.join_log).toBeDefined()
    expect(events.join_log?.type).toBe('player_join')
    expect(events.leave_log).toBeDefined()
    expect(events.leave_log?.type).toBe('player_leave')
    expect(events.region_heart_discover_once).toBeDefined()
    expect(events.region_heart_discover_once?.type).toBe('wgevents_region_enter')
    expect(events.region_nerve_discover_once).toBeDefined()
    expect(events.region_nerve_discover_once?.conditions).toEqual(['%region% startsWith nerve'])
    expect(events.region_soul_discover_once).toBeDefined()
    expect(events.region_soul_discover_once?.conditions).toEqual(['%region% startsWith soul'])
    expect(events.region_soul_discover_once?.actions.default).toEqual([
      'wait: 13',
      'message: &6⌖ &fRegion souls have an unbreakable lodestone',
      'message: &6⌖ &fBind a compass to it to be able to find it again',
    ])
  })

  it('records an on_enter water region as entity type water', () => {
    const coldSea: RegionRecord = {
      world: 'overworld',
      id: 'cold_sea',
      kind: 'water',
      discover: { method: 'on_enter', recipeId: 'none' },
    }
    const events = generateOwnedCEEvents(
      [region('cherrybrook', 'region', 'overworld', 'first_join'), coldSea],
      onboarding,
      { cold_sea: 'hard' }
    )
    const actions = events.cold_sea_discover_once!.actions.default as string[]
    expect(actions[0]).toBe(
      'console_command: explorationcore record %player% overworld water cold_sea Q29sZCBTZWE 3'
    )
    expect(actions.some((a) => a.includes('entity=heart'))).toBe(false)
    expect(actions.some((a) => a.includes('entity=water'))).toBe(true)
    expect(actions.some((a) => a.includes('%explorationcore_water_regions_discovered%'))).toBe(true)
  })

  it('discover_once for nerve keeps the nerve metric lines', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      region('nerve_of_aurpeak', 'nerve', 'overworld', 'on_enter'),
    ]
    const events = generateOwnedCEEvents(regions, onboarding)
    const actions = events['nerve_of_aurpeak_discover_once']!.actions!.default as string[]
    expect(actions.some((a) => a.includes('nerves_discovered'))).toBe(true)
    expect(actions.some((a) => a.includes('entity=nerve'))).toBe(true)
  })

  it('adds discover_once event per on_enter region excluding start region', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      region('desert_ruins', 'region', 'overworld', 'on_enter'),
      region('oak_village', 'village', 'overworld', 'on_enter'),
    ]
    const events = generateOwnedCEEvents(regions, onboarding)
    expect(events['desert_ruins_discover_once']).toBeDefined()
    expect(events['oak_village_discover_once']).toBeDefined()
    expect(events['cherrybrook_discover_once']).toBeUndefined()
  })

  it('discover_once event has correct structure for region', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      region('test_region', 'region', 'overworld', 'on_enter'),
    ]
    const events = generateOwnedCEEvents(regions, onboarding)
    const ev = events['test_region_discover_once']
    expect(ev).toBeDefined()
    expect(ev?.type).toBe('wgevents_region_enter')
    expect(ev?.one_time).toBe(true)
    expect(ev?.conditions).toEqual(['%region% == test_region'])
    expect(Array.isArray(ev?.actions?.default)).toBe(true)
  })

  it('discover_once keeps hyphenated WorldGuard id in the condition', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      region('east-wing', 'region', 'overworld', 'on_enter'),
    ]
    const events = generateOwnedCEEvents(regions, onboarding)
    const ev = events['east-wing_discover_once']
    expect(ev?.conditions).toEqual(['%region% == east-wing'])
  })

  it('discover_once event for village includes village-specific actions', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      region('oak_village', 'village', 'overworld', 'on_enter'),
    ]
    const events = generateOwnedCEEvents(regions, onboarding)
    const ev = events['oak_village_discover_once']
    expect(ev).toBeDefined()
    const actions = ev!.actions!.default as string[]
    expect(actions.some((a) => a.includes('villages_discovered'))).toBe(true)
  })

  it('first_join actions include teleport and start region discovery', () => {
    const regions: RegionRecord[] = [region('cherrybrook', 'region', 'overworld', 'first_join')]
    const events = generateOwnedCEEvents(regions, onboarding)
    const actions = events.first_join!.actions!.default as string[]
    const token = Buffer.from('Cherrybrook', 'utf8').toString('base64url')
    expect(actions[0]).toContain('console_command: tp %player% 100')
    expect(actions[3]).toBe('wait: 10')
    expect(actions[4]).toBe(
      `console_command: explorationcore record %player% overworld region cherrybrook ${token} 0 nocrate`
    )
    const stateIdx = actions.findIndex((a) => a.includes('type=state entity=region'))
    expect(actions.slice(stateIdx + 1, stateIdx + 5)).toEqual([
      'message: &6⌖ &fYour journey has only just begun, Roamer %player%. There is much more to discover...',
      'wait: 5',
      'console_command: exploration book %player%',
      'message: &6⌖ &fEvery great journey has a story. Your Exploration Journal will tell yours.',
    ])
    expect(actions.some((a) => a.includes('Welcome to {SERVER_NAME}'))).toBe(true)
    expect(actions.some((a) => a.includes('aach give'))).toBe(false)
    expect(actions.some((a) => a.includes('starter_compass'))).toBe(false)
    expect(actions.slice(-2)).toEqual([
      'wait: 30',
      'json_message: {"text":"","extra":[{"text":"⌖ ","color":"gold"},{"text":"{SERVER_NAME} is an ExplorationMC server, where discovering the world is a way to progress. Learn more at ","color":"white"},{"text":"explorationmc.com","underlined":true,"color":"white","clickEvent":{"action":"open_url","value":"https://explorationmc.com"}}]}',
    ])
  })

  it('first_join includes starter compass actions when eligible targets exist near spawn', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      {
        world: 'overworld',
        id: 'oak_village',
        kind: 'village',
        discover: { method: 'on_enter', recipeId: 'village' },
        coords: { x: 600, z: 200, y: 64 },
      },
    ]
    const events = generateOwnedCEEvents(regions, onboarding, undefined, undefined, { x: 100, z: 200 })
    const actions = events.first_join!.actions!.default as string[]
    const journalIdx = actions.indexOf(
      'message: &6⌖ &fEvery great journey has a story. Your Exploration Journal will tell yours.'
    )
    expect(actions.slice(journalIdx + 1, journalIdx + 11)).toEqual([
      'wait: 10',
      'message: §6⌖ §rAmong your belongings, you find a mysterious compass... Where might it lead?',
      'console_command: starter_compass %player%',
      'wait: 20',
      'title: 20;100;20;Your first reward!;Open crates with /cc',
      'console_command: cc give virtual RegionCrate 1 %player%',
      'message: §6⌖ §rDiscovering new places earns you crate rewards! Open yours with /cc',
      'wait: 30',
      'console_command: guides book %player%',
      'message: §6⌖ §rYour Exploration Field Guide offers guidance for the journey ahead.',
    ])
  })

  it('does not emit structure discover_once without structureFamilies', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      {
        world: 'overworld',
        id: 'inner_core',
        kind: 'structure',
        structureType: 'ancient_city',
        discover: { method: 'on_enter', recipeId: 'none' },
      },
    ]
    const events = generateOwnedCEEvents(regions, onboarding)
    expect(events['inner_core_discover_once']).toBeUndefined()
  })

  it('emits structure discover_once with metrics for the family counter only', () => {
    const families = {
      ancient_city: { label: 'Ancient Cities', counter: 'ancient_cities_found' },
    }
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      {
        world: 'overworld',
        id: 'inner_core',
        kind: 'structure',
        structureType: 'ancient_city',
        discover: { method: 'on_enter', recipeId: 'none' },
      },
    ]
    const events = generateOwnedCEEvents(regions, onboarding, undefined, families)
    const ev = events['inner_core_discover_once']
    expect(ev).toBeDefined()
    expect(ev?.type).toBe('wgevents_region_enter')
    expect(ev?.one_time).toBe(true)
    expect(ev?.conditions).toEqual(['%region% == inner_core'])
    const actions = ev!.actions!.default as string[]
    expect(actions).toEqual([
      'console_command: explorationcore record %player% overworld structure inner_core SW5uZXIgQ29yZQ 0 ancient_city',
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=structure player=%player% uuid=%player_uuid% region=Inner Core diff=0',
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=structure player=%player% uuid=%player_uuid% ancient_cities_found=%explorationcore_ancient_cities_found% structures_found=%explorationcore_structures_found%',
    ])
    expect(actions.some((a) => a.includes('cc give virtual'))).toBe(false)
    expect(actions.some((a) => a.includes('total_discovered'))).toBe(false)
  })
})

describe('partitionOwnedCEEventsForFragments', () => {
  it('places first_join, join_log, leave_log in server-core; region heart tip in overworld-regions', () => {
    const regions: RegionRecord[] = [region('cherrybrook', 'region', 'overworld', 'first_join')]
    const owned = generateOwnedCEEvents(regions, onboarding)
    const parts = partitionOwnedCEEventsForFragments(owned, regions)
    expect(parts['server-core'].first_join).toBeDefined()
    expect(parts['server-core'].join_log).toBeDefined()
    expect(parts['server-core'].leave_log).toBeDefined()
    expect(parts['overworld-regions'].region_heart_discover_once).toBeDefined()
    expect(parts['overworld-regions'].region_nerve_discover_once).toBeDefined()
    expect(parts['overworld-regions'].region_soul_discover_once).toBeDefined()
  })

  it('splits discover_once by kind and world', () => {
    const regions: RegionRecord[] = [
      region('cherrybrook', 'region', 'overworld', 'first_join'),
      region('v1', 'village', 'overworld', 'on_enter'),
      region('h1', 'heart', 'overworld', 'on_enter'),
      region('h2', 'heart', 'nether', 'on_enter'),
      region('n1', 'nerve', 'overworld', 'on_enter'),
      region('s1', 'soul', 'overworld', 'on_enter'),
      region('r1', 'region', 'overworld', 'on_enter'),
      region('r2', 'region', 'nether', 'on_enter'),
    ]
    const owned = generateOwnedCEEvents(regions, onboarding)
    const parts = partitionOwnedCEEventsForFragments(owned, regions)
    expect(parts['overworld-villages'].v1_discover_once).toBeDefined()
    expect(parts['overworld-hearts'].h1_discover_once).toBeDefined()
    expect(parts['overworld-nerves'].n1_discover_once).toBeDefined()
    expect(parts['overworld-souls'].s1_discover_once).toBeDefined()
    expect(parts['nether-hearts'].h2_discover_once).toBeDefined()
    expect(parts['overworld-regions'].r1_discover_once).toBeDefined()
    expect(parts['nether-regions'].r2_discover_once).toBeDefined()
  })

  it('routes nether structures to nether-structures fragment', () => {
    const families = {
      bastion: { label: 'Bastions', shortLabel: 'Bastions', counter: 'bastions_found' },
      ancient_city: { label: 'Ancient Cities', shortLabel: 'Cities', counter: 'ancient_cities_found' },
    }
    const regions: RegionRecord[] = [
      { ...region('bastion_1', 'structure', 'nether', 'on_enter'), structureType: 'bastion' },
      { ...region('city_1', 'structure', 'overworld', 'on_enter'), structureType: 'ancient_city' },
    ]
    const owned = generateOwnedCEEvents(regions, onboarding, families)
    const parts = partitionOwnedCEEventsForFragments(owned, regions)
    expect(parts['nether-structures'].bastion_1_discover_once).toBeDefined()
    expect(parts['overworld-structures'].city_1_discover_once).toBeDefined()
  })
})

describe('buildCEConfigBundle', () => {
  it('keeps relocated server-core events out of the main file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ce-bundle-'))
    const tpl = path.join(dir, 'tpl.yml')
    fs.writeFileSync(
      tpl,
      [
        'Config:',
        '  x: 1',
        'Messages:',
        '  p: hi',
        'Events:',
        '  world_change:',
        '    type: player_world_change',
        '    actions:',
        '      default: []',
        '  store_reminder_on_join:',
        '    type: player_join',
        '    actions:',
        '      default: []',
        '  keep_me:',
        '    type: player_join',
        '    one_time: false',
        '    actions:',
        '      default: []',
        '',
      ].join('\n'),
      'utf-8'
    )
    const regions: RegionRecord[] = [region('cherrybrook', 'region', 'overworld', 'first_join')]
    const owned = generateOwnedCEEvents(regions, onboarding)
    const bundle = buildCEConfigBundle(tpl, owned, regions)
    expect(bundle.mainYaml).toContain('keep_me')
    expect(bundle.mainYaml).not.toContain('world_change')
    expect(bundle.mainYaml).not.toContain('store_reminder_on_join')
    expect(bundle.eventFragmentYamls['server-core']).toContain('world_change')
    expect(bundle.eventFragmentYamls['server-core']).toContain('store_reminder_on_join')
    expect(bundle.eventFragmentYamls['server-core']).toContain('first_join')
    expect(bundle.eventFragmentYamls).not.toHaveProperty('enchantments')
    expect(bundle.eventFragmentYamls).not.toHaveProperty('potions')
  })

  it('keeps the template quote style and list layout in the main file', () => {
    const bundled = path.join(
      __dirname,
      '..',
      'reference',
      'plugin config files',
      'to be bundled',
      'conditionalevents-config.yml'
    )
    const bundle = buildCEConfigBundle(bundled, {}, [])
    expect(bundle.mainYaml).toContain(
      "commandNoPermissions: '&cYou don''t have permissions to use this command.'"
    )
    expect(bundle.mainYaml).toContain('register_commands:\n  - hello\n')
    expect(bundle.mainYaml).toContain('placeholderAPICooldownReady: Ready!\n')
    expect(bundle.mainYaml).toContain(
      "playerHasNotPlayedRecentlyOrNoData: '&cThat player has not played recently or doesn''t\n    have any data.'"
    )
    expect(bundle.mainYaml.endsWith('Events: {}\n')).toBe(true)
    expect(bundle.mainYaml).not.toContain("\"don't")
  })
})

function generateWithRecording(
  regions: RegionRecord[],
  regionBands?: Record<string, string>,
  structureFamilies?: Record<string, { label: string; counter: string }>,
  start: OnboardingConfig = onboarding
) {
  return generateOwnedCEEvents(regions, start, regionBands, structureFamilies)
}

describe('ExplorationCore record commands', () => {
  const start = region('cherrybrook', 'region', 'overworld', 'first_join')

  it('prepends a region command from the band and the label', () => {
    const events = generateWithRecording(
      [start, region('sakonotur', 'region')],
      { sakonotur: 'normal' }
    )
    const actions = events.sakonotur_discover_once!.actions.default as string[]
    expect(actions[0]).toBe(
      'console_command: explorationcore record %player% overworld region sakonotur U2Frb25vdHVy 2'
    )
    expect(actions[0]).not.toContain('nocrate')
    expect(actions[1]).toContain('region=Sakonotur diff=2')
  })

  it('records a heart and a nerve under their own titles at difficulty 0', () => {
    const events = generateWithRecording([
      start,
      region('heart_of_sakonotur', 'heart', 'overworld', 'on_enter', {
        discover: {
          method: 'on_enter',
          recipeId: 'heart',
          displayNameOverride: 'Not The Parent',
        },
      }),
      region('nerve_of_sakonotur', 'nerve'),
    ])
    const heart = events.heart_of_sakonotur_discover_once!.actions.default as string[]
    const nerve = events.nerve_of_sakonotur_discover_once!.actions.default as string[]
    expect(heart[0]).toBe(
      'console_command: explorationcore record %player% overworld heart heart_of_sakonotur SGVhcnQgb2YgU2Frb25vdHVy 0'
    )
    expect(heart[1]).toContain('type=discovery entity=heart')
    expect(heart.some((a) => a.includes('region=Sakonotur'))).toBe(true)
    expect(nerve[0]).toBe(
      'console_command: explorationcore record %player% overworld nerve nerve_of_sakonotur TmVydmUgb2YgU2Frb25vdHVy 0'
    )
  })

  it('records a soul under its own title at difficulty 0', () => {
    const events = generateWithRecording([
      start,
      region('soul_of_sakonotur', 'soul', 'overworld', 'on_enter', {
        discover: {
          method: 'on_enter',
          recipeId: 'soul',
          displayNameOverride: 'Not The Parent',
        },
      }),
    ])
    const soul = events.soul_of_sakonotur_discover_once!.actions.default as string[]
    expect(soul[0]).toBe(
      'console_command: explorationcore record %player% overworld soul soul_of_sakonotur U291bCBvZiBTYWtvbm90dXI 0'
    )
    expect(soul[1]).toContain('type=discovery entity=soul')
    expect(soul[1]).toContain('diff=0')
    expect(soul.some((a) => a.includes('region=Sakonotur'))).toBe(true)
    expect(soul.some((a) => a.includes('souls=%explorationcore_souls_discovered%'))).toBe(true)
  })

  it('prepends a structure command and leaves the later actions in place', () => {
    const families = {
      ancient_city: { label: 'Ancient Cities', counter: 'ancient_cities_found' },
    }
    const events = generateWithRecording(
      [
        start,
        {
          world: 'overworld' as const,
          id: 'inner_core',
          kind: 'structure' as const,
          structureType: 'ancient_city',
          discover: { method: 'on_enter' as const, recipeId: 'none' as const },
        },
      ],
      undefined,
      families
    )
    const actions = events.inner_core_discover_once!.actions.default as string[]
    expect(actions[0]).toBe(
      'console_command: explorationcore record %player% overworld structure inner_core SW5uZXIgQ29yZQ 0 ancient_city'
    )
    expect(actions.slice(1)).toEqual([
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=structure player=%player% uuid=%player_uuid% region=Inner Core diff=0',
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=structure player=%player% uuid=%player_uuid% ancient_cities_found=%explorationcore_ancient_cities_found% structures_found=%explorationcore_structures_found%',
    ])
  })

  it('skips a structure with no family counter when recording is on', () => {
    const events = generateWithRecording([
      start,
      {
        world: 'overworld',
        id: 'lonely_ruin',
        kind: 'structure',
        structureType: 'ocean_ruin',
        discover: { method: 'on_enter', recipeId: 'none' },
      },
    ])
    expect(events.lonely_ruin_discover_once).toBeUndefined()
  })

  it('fails a recorded structure whose type is empty or contains whitespace', () => {
    const spaced = {
      world: 'overworld' as const,
      id: 'ocean_ruin_37',
      kind: 'structure' as const,
      structureType: 'ocean ruin',
      discover: { method: 'on_enter' as const, recipeId: 'none' as const },
    }
    const families = {
      'ocean ruin': { label: 'Ocean Ruins', counter: 'ocean_ruins_found' },
    }
    expect(() => generateWithRecording([start, spaced], undefined, families)).toThrow(/ocean_ruin_37/)
  })

  it('uses the nether world on the command and leaves the state line alone', () => {
    const events = generateWithRecording(
      [start, region('ash_trail', 'region', 'nether')],
      { ash_trail: 'hard' }
    )
    const actions = events.ash_trail_discover_once!.actions.default as string[]
    expect(actions[0]).toContain('explorationcore record %player% nether region ash_trail ')
    expect(actions[0]?.endsWith(' 3')).toBe(true)
    expect(
      actions.some((a) => a.includes('regions=%explorationcore_regions_discovered%'))
    ).toBe(true)
  })

  it('records first_join as a region after the welcome wait', () => {
    const events = generateWithRecording([start])
    const actions = events.first_join!.actions.default as string[]
    const token = Buffer.from('Cherrybrook', 'utf8').toString('base64url')
    expect(actions[0]).toContain('console_command: tp %player%')
    expect(actions[4]).toBe(
      `console_command: explorationcore record %player% overworld region cherrybrook ${token} 0 nocrate`
    )
    expect(events.join_log!.actions.default.join(' ')).not.toContain('explorationcore')
    expect(events.leave_log!.actions.default.join(' ')).not.toContain('explorationcore')
    expect(events.region_heart_discover_once!.actions.default.join(' ')).not.toContain('explorationcore')
    expect(events.region_nerve_discover_once!.actions.default.join(' ')).not.toContain('explorationcore')
  })

  it('records a village start region as entity type region', () => {
    const villageOnboarding: OnboardingConfig = {
      startRegionId: 'oak_village',
      teleport: onboarding.teleport,
    }
    const events = generateWithRecording(
      [region('oak_village', 'village', 'overworld', 'first_join')],
      undefined,
      undefined,
      villageOnboarding
    )
    const record = (events.first_join!.actions.default as string[]).find((line) =>
      line.includes('explorationcore record')
    )
    expect(record).toContain(' overworld region oak_village ')
    expect(record).not.toContain(' village ')
    expect(record?.endsWith(' nocrate')).toBe(true)
  })

  it('emits end and system discoveries without a record command', () => {
    const endRegion: RegionRecord = {
      world: 'end',
      id: 'outer_islands',
      kind: 'region',
      discover: { method: 'on_enter', recipeId: 'end_region' },
    }
    const events = generateWithRecording([
      start,
      endRegion,
      region('spawn', 'system', 'overworld', 'on_enter'),
    ])
    const endActions = events.outer_islands_discover_once!.actions.default as string[]
    const systemActions = events.spawn_discover_once!.actions.default as string[]
    expect(endActions.join(' ')).not.toContain('explorationcore record')
    expect(endActions[0]).toContain('type=discovery entity=region')
    expect(systemActions.join(' ')).not.toContain('explorationcore record')
    expect(systemActions[0]).toContain('type=discovery entity=heart')
  })

  it('fails the build for a bad id, a blank display name, and a missing start region', () => {
    expect(() =>
      generateWithRecording([start, region('bad id', 'region')])
    ).toThrow(/bad id/)
    expect(() =>
      generateWithRecording([
        start,
        region('sakonotur', 'region', 'overworld', 'on_enter', {
          discover: { method: 'on_enter', recipeId: 'region', displayNameOverride: '   ' },
        }),
      ])
    ).toThrow(/sakonotur/)
    expect(() => generateWithRecording([region('other_place', 'region')])).toThrow(/cherrybrook/)
  })
})
