import { describe, expect, it } from 'vitest'
const yaml = require('yaml')

import { renderExplorationConfigYaml } from './explorationConfig'

describe('renderExplorationConfigYaml', () => {
  it('writes the config name as a plain server-name', () => {
    const text = renderExplorationConfigYaml('Charidh')
    expect(text).toContain('server-name: Charidh\n')
    expect(text).toContain('file: exploration.db\n')
    expect(text).toContain('debug: false\n')
    expect(text).toContain('# Stored with every discovery.')
    expect(text).toContain('# Relative paths are resolved inside plugins/ExplorationCore/.')
    expect(text).toContain('# Logs each recorded discovery and each ignored duplicate.')
    expect(text).toContain('# Prefix for player-facing exploration chat notifications.')
    expect(text).toContain('# Leave blank to disable.')

    const parsed = yaml.parse(text)
    expect(parsed['server-name']).toBe('Charidh')
    expect(parsed.database.file).toBe('exploration.db')
    expect(parsed.debug).toBe(false)
    expect(parsed.messages.prefix).toBe('§6⌖ §r')
    expect(text).toContain('# UUIDs left out of the first-discoverer line. Their discoveries still record.')
    expect(text).toContain('    #verzion\n    - "f7d0c52a-f9cd-49f4-9f21-16e988fdf4fc"')
    expect(text.indexOf('messages:')).toBeLessThan(text.indexOf('first-discoverer:'))
    expect(text.indexOf('first-discoverer:')).toBeLessThan(text.indexOf('rewards:'))
    expect(parsed['first-discoverer']['excluded-players']).toEqual([
      'f7d0c52a-f9cd-49f4-9f21-16e988fdf4fc',
    ])

    expect(text).toContain('# Experience and claim blocks for a structure the moment it is first recorded.')
    expect(text).toContain('# {player} and {amount} are filled in when the command is dispatched.')
    expect(parsed.rewards.enabled).toBe(true)
    expect(parsed.rewards['claimblocks-command']).toBe('acb {player} {amount}')
    expect(parsed.rewards.structures.ancient_city).toEqual({ xp: 500, claimblocks: 50 })
    expect(parsed.rewards.structures.swamp_hut).toEqual({ xp: 130, claimblocks: 15 })
    expect(parsed.rewards.structures.woodland_mansion).toEqual({ xp: 350, claimblocks: 35 })
    expect(parsed.rewards.structures.ocean_monument).toEqual({ xp: 120, claimblocks: 14 })

    expect(text).toContain('# CrazyCrates presents the reward.')
    expect(parsed['discovery-crates'].enabled).toBe(true)
    expect(parsed['discovery-crates'].command).toBe('cc give virtual {crate} 1 {player}')
    expect(parsed['discovery-crates'].rewards).toEqual({
      overworld_region: 'RegionCrate',
      nether_region: 'RegionCrate',
      overworld_village: 'VillageCrate',
      overworld_heart: 'HeartCrate',
      nether_heart: 'HeartCrate',
      overworld_nerve: 'NerveCrate',
      overworld_soul: 'SoulCrate',
    })
    expect(parsed.detection.soul).toEqual({
      'horizontal-radius': 256,
      'vertical-radius': 128,
    })
    expect(parsed.detection.soul.place).toBeUndefined()
    expect(parsed.detection.soul.ores).toBeUndefined()

    expect(text).toContain('# The player is not notified.')
    expect(parsed['region-books'].enabled).toBe(true)
    expect(parsed['region-books'].command).toBe(
      'lp user {player} permission set bookgui.book.{region} true'
    )

    expect(text).toContain('# Sites are read from plugins/ExplorationCore/detection-sites.yml.')
    expect(parsed.detection.enabled).toBe(true)
    expect(parsed.detection['max-probability']).toBe(0.9)
    expect(parsed.detection.falloff).toBe(1.5)
    expect(parsed.detection.worlds).toEqual({ overworld: 'world' })
    expect(parsed.detection.heart).toEqual({
      'horizontal-radius': 256,
      'vertical-radius': 64,
      place: 'SHORT_GRASS',
      become: 'POPPY',
    })
    expect(parsed.detection.nerve).toEqual({
      'horizontal-radius': 256,
      'vertical-radius': 32,
      ores: ['REDSTONE_ORE', 'DEEPSLATE_REDSTONE_ORE'],
      drop: 'COAL',
    })
  })

  it('quotes a name that is not a plain YAML scalar', () => {
    const text = renderExplorationConfigYaml('Charidh: East')
    const parsed = yaml.parse(text)
    expect(parsed['server-name']).toBe('Charidh: East')
  })

  it('refuses a blank server name', () => {
    expect(() => renderExplorationConfigYaml('   ')).toThrow(/blank/)
  })
})
