import { describe, it, expect } from 'vitest'
import path from 'path'
import { generateMCConfig } from './mcGenerator'
import type { OnboardingConfig, RegionRecord } from './types'

const FIXTURE_PATH = path.join(__dirname, 'fixtures', 'mc-template.yml')

function region(id: string, kind: 'region' | 'village' | 'heart', world: 'overworld' | 'nether' = 'overworld'): RegionRecord {
  return {
    world,
    id,
    kind,
    discover: { method: 'on_enter', recipeId: 'region' },
  }
}

describe('generateMCConfig', () => {
  it('replaces SERVER_NAME and TEBEX_SUBDOMAIN in output', () => {
    const out = generateMCConfig(FIXTURE_PATH, 'My Server', 'charidh', [], false)
    expect(out).toContain('My Server')
    expect(out).toContain('charidh')
    expect(out).not.toContain('{SERVER_NAME}')
    expect(out).not.toContain('{TEBEX_SUBDOMAIN}')
    expect(out).toMatch(/vote_reward:/)
    expect(out).toContain("'minecraft:give $arg1 paper 32'")
  })

  it('omits discord command block', () => {
    const out = generateMCConfig(FIXTURE_PATH, 'Srv', 'srv', [], false)
    expect(out).not.toMatch(/discord:/)
  })

  it('when hasLore is false, omits lore and server_guide_lore and Lore line in server_guides', () => {
    const out = generateMCConfig(FIXTURE_PATH, 'Srv', 'srv', [], false)
    expect(out).not.toMatch(/lore:/)
    expect(out).not.toMatch(/server_guide_lore:/)
    expect(out).not.toContain('&e> Lore; &d/guidelore;/guidelore')
    expect(out).toContain('Other line')
  })

  it('when hasLore is true, keeps lore and sets tab_completer from overworld regions', () => {
    const regions: RegionRecord[] = [
      region('z_region', 'region'),
      region('a_region', 'region'),
      region('nether_place', 'region', 'nether'),
      region('oak_village', 'village'),
    ]
    const out = generateMCConfig(FIXTURE_PATH, 'Srv', 'srv', regions, true)
    expect(out).toMatch(/lore:/)
    expect(out).toContain('a_region')
    expect(out).toContain('z_region')
    expect(out).not.toContain('nether_place')
    expect(out).not.toContain('oak_village')
  })

  it('tab_completer is sorted alphabetically', () => {
    const regions: RegionRecord[] = [region('cherrybrook', 'region'), region('desert_ruins', 'region')]
    const out = generateMCConfig(FIXTURE_PATH, 'Srv', 'srv', regions, true)
    const cherryIdx = out.indexOf('cherrybrook')
    const desertIdx = out.indexOf('desert_ruins')
    expect(cherryIdx).toBeLessThan(desertIdx)
  })

  it('merges vote_compass commands when regions have compass coords', () => {
    const regions: RegionRecord[] = [
      {
        world: 'overworld',
        id: 'cherrybrook',
        kind: 'village',
        discover: { method: 'on_enter', recipeId: 'village' },
        coords: { x: 224, y: 99, z: -848 },
      },
      {
        world: 'overworld',
        id: 'heart_of_test',
        kind: 'heart',
        discover: { method: 'on_enter', recipeId: 'heart' },
        coords: { x: 10, y: 20, z: 30 },
      },
    ]
    const out = generateMCConfig(FIXTURE_PATH, 'Srv', 'srv', regions, false)
    const rewardIdx = out.indexOf('vote_reward:')
    const compassIdx = out.indexOf('vote_compass:')
    expect(rewardIdx).toBeGreaterThan(-1)
    expect(compassIdx).toBeGreaterThan(rewardIdx)
    expect(out).toMatch(/type: RUN_CONSOLE_RANDOM/)
    expect(out).toContain("'random_village_compass $arg1'")
    expect(out).toContain("'random_heart_compass $arg1'")
    expect(out).toContain("'minecraft:give $arg1 minecraft:compass")
    expect(out).toContain('target_id:"cherrybrook"')
    expect(out).toContain("Wayfinder''s Compass")
  })

  it('omits compass commands when no coords are present', () => {
    const regions: RegionRecord[] = [region('oak_village', 'village')]
    const out = generateMCConfig(FIXTURE_PATH, 'Srv', 'srv', regions, false)
    expect(out).not.toMatch(/vote_compass:/)
  })

  it('merges starter_compass when onboarding and eligible near-spawn targets exist', () => {
    const onboarding: OnboardingConfig = {
      startRegionId: 'cherrybrook',
      teleport: { world: 'world', x: 100, y: 64, z: 200 },
    }
    const regions: RegionRecord[] = [
      {
        world: 'overworld',
        id: 'cherrybrook',
        kind: 'region',
        discover: { method: 'first_join', recipeId: 'region' },
        coords: { x: 100, z: 200 },
      },
      {
        world: 'overworld',
        id: 'oak_village',
        kind: 'village',
        discover: { method: 'on_enter', recipeId: 'village' },
        coords: { x: 600, z: 200, y: 64 },
      },
    ]
    const out = generateMCConfig(FIXTURE_PATH, 'Srv', 'srv', regions, false, { x: 100, z: 200 }, onboarding)
    expect(out).toMatch(/starter_compass:/)
    expect(out).toContain("'random_village_compass_near_spawn $arg1'")
    expect(out).toContain('reward_source:"starter"')
  })
})
