import { describe, it, expect } from 'vitest'
import {
  assignCompassFlavourNames,
  buildCompassCustomData,
  buildCompassGiveLine,
  buildVoteCompassRuncmd,
  generateCompassCommands,
  generateVoteRewardCommand,
  VILLAGE_COMPASS_NAMES,
  VOTE_REWARD_GIVE_LINES,
} from './mcCompassCommands'
import type { RegionRecord } from './types'
import { Scalar } from 'yaml'

function runcmdLineValues(runcmd: Scalar[]): string[] {
  return runcmd.map((line) => String(line.value))
}

function compassRegion(
  id: string,
  kind: RegionRecord['kind'],
  coords: { x: number; y?: number; z: number },
  world: RegionRecord['world'] = 'overworld',
  discover: RegionRecord['discover'] = { method: 'on_enter', recipeId: 'village' }
): RegionRecord {
  return { world, id, kind, discover, coords }
}

describe('assignCompassFlavourNames', () => {
  it('round-robins names on id-sorted regions', () => {
    const regions = [
      compassRegion('z_village', 'village', { x: 1, z: 2 }),
      compassRegion('a_village', 'village', { x: 3, z: 4 }),
    ]
    const names = assignCompassFlavourNames(regions, VILLAGE_COMPASS_NAMES)
    expect(names.get('a_village')).toBe(VILLAGE_COMPASS_NAMES[0])
    expect(names.get('z_village')).toBe(VILLAGE_COMPASS_NAMES[1])
  })
})

describe('buildCompassGiveLine', () => {
  it('includes lodestone, flavour name, and custom_data', () => {
    const region = compassRegion('cherrybrook', 'village', { x: 224, y: 99, z: -848 })
    const line = buildCompassGiveLine(region, "Wayfinder's Compass", 'vote')
    expect(line.startsWith('minecraft:give ')).toBe(true)
    expect(line).toContain('pos:[I;224,99,-848]')
    expect(line).toContain('dimension:"minecraft:overworld"')
    expect(line).toContain('"text":"Wayfinder\'s Compass"')
    expect(line).toContain('target_type:"village"')
    expect(line).toContain('target_id:"cherrybrook"')
    expect(line).toContain('target_name:"Cherrybrook"')
    expect(line).toContain('reward_source:"vote"')
  })

  it('uses default y 0 and nether dimension when needed', () => {
    const region = compassRegion(
      'heart_of_ember',
      'heart',
      { x: 10, z: -20 },
      'nether',
      { method: 'on_enter', recipeId: 'nether_heart' }
    )
    const line = buildCompassGiveLine(region, 'Ancient Compass', 'vote')
    expect(line).toContain('pos:[I;10,0,-20]')
    expect(line).toContain('dimension:"minecraft:the_nether"')
    expect(line).toContain('target_type:"heart"')
  })

  it('uses displayNameOverride for target_name', () => {
    const region: RegionRecord = {
      ...compassRegion('inner_core', 'structure', { x: 1, y: -32, z: 2 }),
      discover: {
        method: 'on_enter',
        recipeId: 'region',
        displayNameOverride: 'Deep Core',
      },
    }
    expect(buildCompassCustomData(region, 'vote')).toContain('target_name:"Deep Core"')
  })
})

describe('generateVoteRewardCommand', () => {
  it('builds vote_reward with quoted console give lines', () => {
    const commands = generateVoteRewardCommand()
    expect(commands.vote_reward).toMatchObject({
      command: '/vote_reward',
      type: 'RUN_CONSOLE_RANDOM',
      register: true,
      required_args: 1,
    })
    const runcmd = (commands.vote_reward as { runcmd: Scalar[] }).runcmd
    expect(runcmd).toHaveLength(VOTE_REWARD_GIVE_LINES.length)
    expect(runcmdLineValues(runcmd)).toEqual([...VOTE_REWARD_GIVE_LINES])
  })
})

describe('generateCompassCommands', () => {
  it('returns undefined when no compass targets have coords', () => {
    const regions: RegionRecord[] = [
      { world: 'overworld', id: 'oak_village', kind: 'village', discover: { method: 'on_enter', recipeId: 'village' } },
    ]
    expect(generateCompassCommands(regions)).toBeUndefined()
  })

  it('builds vote_compass and only non-empty inner commands', () => {
    const regions = [
      compassRegion('cherrybrook', 'village', { x: 1, z: 2 }),
      compassRegion('heart_of_test', 'heart', { x: 3, y: 4, z: 5 }),
    ]
    const commands = generateCompassCommands(regions)!
    expect(commands.vote_compass).toMatchObject({
      command: '/vote_compass',
      type: 'RUN_CONSOLE_RANDOM',
      register: true,
      required_args: 1,
    })
    expect(runcmdLineValues((commands.vote_compass as { runcmd: Scalar[] }).runcmd)).toEqual([
      'random_village_compass $arg1',
      'random_village_compass $arg1',
      'random_heart_compass $arg1',
    ])
    expect(commands.random_village_compass).toMatchObject({
      type: 'RUN_CONSOLE_RANDOM',
      register: true,
    })
    expect(commands.random_heart_compass).toBeDefined()
    expect(commands.random_nerve_compass).toBeUndefined()
    expect(commands.random_structure_compass).toBeUndefined()
  })

  it('omits regions without coords from inner runcmd pools', () => {
    const regions: RegionRecord[] = [
      compassRegion('a_village', 'village', { x: 1, z: 2 }),
      { world: 'overworld', id: 'b_village', kind: 'village', discover: { method: 'on_enter', recipeId: 'village' } },
    ]
    const commands = generateCompassCommands(regions)!
    const village = commands.random_village_compass as { runcmd: Scalar[] }
    expect(village.runcmd).toHaveLength(1)
    expect(village.runcmd[0].value).toContain('target_id:"a_village"')
  })

  it('weights vote_compass runcmd 4:2:1:1 for structure:village:heart:nerve', () => {
    const regions = [
      compassRegion('a_village', 'village', { x: 1, z: 2 }),
      compassRegion('heart_of_test', 'heart', { x: 3, z: 4 }),
      compassRegion('nerve_of_test', 'nerve', { x: 5, z: 6 }),
      compassRegion('inner_core', 'structure', { x: 7, z: 8 }),
    ]
    const runcmd = buildVoteCompassRuncmd(new Set(['structure', 'village', 'heart', 'nerve']))
    expect(runcmdLineValues(runcmd)).toEqual([
      'random_structure_compass $arg1',
      'random_structure_compass $arg1',
      'random_structure_compass $arg1',
      'random_structure_compass $arg1',
      'random_village_compass $arg1',
      'random_village_compass $arg1',
      'random_heart_compass $arg1',
      'random_nerve_compass $arg1',
    ])
    expect(
      runcmdLineValues(
        (generateCompassCommands(regions)!.vote_compass as { runcmd: Scalar[] }).runcmd
      )
    ).toEqual(runcmdLineValues(runcmd))
  })
})
