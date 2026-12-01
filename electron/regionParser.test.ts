import { mkdtempSync, writeFileSync, unlinkSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { describe, it, expect, vi } from 'vitest'
import { classifyRegion, importRegionsMeta, parseRegionCoords } from './regionParser'

describe('classifyRegion', () => {
  const noOnboarding = { startRegionId: '', teleport: { world: 'world', x: 0, z: 0 } }

  it('spawn -> system, disabled, none', () => {
    const result = classifyRegion('spawn', {}, 'overworld', noOnboarding)
    expect(result.kind).toBe('system')
    expect(result.discover.method).toBe('disabled')
    expect(result.discover.recipeId).toBe('none')
  })

  it('heart_of_monkvos -> heart, on_enter, heart', () => {
    const result = classifyRegion('heart_of_monkvos', {}, 'overworld', noOnboarding)
    expect(result.kind).toBe('heart')
    expect(result.discover.method).toBe('on_enter')
    expect(result.discover.recipeId).toBe('heart')
  })

  it('heart_of_nether_x -> heart, on_enter, nether_heart', () => {
    const result = classifyRegion('heart_of_nether_x', {}, 'nether', noOnboarding)
    expect(result.kind).toBe('heart')
    expect(result.discover.method).toBe('on_enter')
    expect(result.discover.recipeId).toBe('nether_heart')
  })

  it('nerve_of_aurpeak -> nerve, on_enter, nerve (overworld)', () => {
    const result = classifyRegion('nerve_of_aurpeak', {}, 'overworld', noOnboarding)
    expect(result.kind).toBe('nerve')
    expect(result.discover.method).toBe('on_enter')
    expect(result.discover.recipeId).toBe('nerve')
  })

  it('soul_of_aurpeak -> soul, on_enter, soul (overworld)', () => {
    const result = classifyRegion('soul_of_aurpeak', {}, 'overworld', noOnboarding)
    expect(result.kind).toBe('soul')
    expect(result.discover.method).toBe('on_enter')
    expect(result.discover.recipeId).toBe('soul')
  })

  it('soul_of_x on nether is not classified as soul', () => {
    const result = classifyRegion('soul_of_x', {}, 'nether', noOnboarding)
    expect(result.kind).toBe('region')
    expect(result.discover.recipeId).toBe('nether_region')
  })

  it('nerve_of_x on nether is not classified as nerve', () => {
    const result = classifyRegion('nerve_of_x', {}, 'nether', noOnboarding)
    expect(result.kind).toBe('region')
    expect(result.discover.recipeId).toBe('nether_region')
  })

  it('first-join region cherrybrook -> region, first_join, region', () => {
    const onboarding = {
      startRegionId: 'cherrybrook',
      teleport: { world: 'world', x: 0, z: 0 },
    }
    const result = classifyRegion('cherrybrook', {}, 'overworld', onboarding)
    expect(result.kind).toBe('region')
    expect(result.discover.method).toBe('first_join')
    expect(result.discover.recipeId).toBe('region')
  })

  it('village (greeting contains village) -> village, on_enter, region', () => {
    const result = classifyRegion(
      'oak_village',
      { flags: { greeting: 'Welcome to the Village!' } },
      'overworld',
      noOnboarding
    )
    expect(result.kind).toBe('village')
    expect(result.discover.method).toBe('on_enter')
    expect(result.discover.recipeId).toBe('region')
  })

  it('regular region (empty greeting) -> region, on_enter, region', () => {
    const result = classifyRegion(
      'desert_ruins',
      { flags: { greeting: '' } },
      'overworld',
      noOnboarding
    )
    expect(result.kind).toBe('region')
    expect(result.discover.method).toBe('on_enter')
    expect(result.discover.recipeId).toBe('region')
  })

  it('nether region -> region, on_enter, nether_region', () => {
    const result = classifyRegion('nether_fortress', {}, 'nether', noOnboarding)
    expect(result.kind).toBe('region')
    expect(result.discover.method).toBe('on_enter')
    expect(result.discover.recipeId).toBe('nether_region')
  })
})

describe('importRegionsMeta', () => {
  it('derives recipeId when discover.recipeId is omitted', () => {
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'm.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: spawn
    world: overworld
    kind: system
    discover:
      method: disabled
  - id: rotherhithe
    world: overworld
    kind: village
    discover:
      method: on_enter
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const spawn = result.regions.find((r) => r.id === 'spawn')
      const village = result.regions.find((r) => r.id === 'rotherhithe')
      expect(spawn?.discover.recipeId).toBe('none')
      expect(village?.discover.recipeId).toBe('village')
    } finally {
      unlinkSync(filePath)
    }
  })

  it('parses structureFamilies and skips invalid structure rows', () => {
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 's.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
structureFamilies:
  ancient_city:
    label: Ancient Cities
    shortLabel: Ancient Cities
    counter: ancient_cities_found
regions:
  - id: good_poi
    world: overworld
    kind: structure
    structureType: ancient_city
    discover:
      method: on_enter
  - id: bad_missing_type
    world: overworld
    kind: structure
    discover:
      method: on_enter
  - id: bad_unknown_family
    world: overworld
    kind: structure
    structureType: igloo
    discover:
      method: on_enter
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      expect(result.structureFamilies?.ancient_city).toEqual({
        label: 'Ancient Cities',
        shortLabel: 'Ancient Cities',
        counter: 'ancient_cities_found',
      })
      expect(result.regions.map((r) => r.id)).toEqual(['good_poi'])
    } finally {
      unlinkSync(filePath)
    }
  })

  it('imports kind soul and derives recipeId soul', () => {
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 's.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: soul_of_aurpeak
    world: overworld
    kind: soul
    discover:
      method: on_enter
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const soul = result.regions.find((r) => r.id === 'soul_of_aurpeak')
      expect(soul?.kind).toBe('soul')
      expect(soul?.discover.recipeId).toBe('soul')
    } finally {
      unlinkSync(filePath)
    }
  })

  it('imports kind nerve and derives recipeId nerve', () => {
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'n.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: nerve_of_aurpeak
    world: overworld
    kind: nerve
    discover:
      method: on_enter
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const nerve = result.regions.find((r) => r.id === 'nerve_of_aurpeak')
      expect(nerve?.kind).toBe('nerve')
      expect(nerve?.discover.recipeId).toBe('nerve')
    } finally {
      unlinkSync(filePath)
    }
  })

  it('skips nerve rows when file world is nether', () => {
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'nn.yml')
    writeFileSync(
      filePath,
      `format: 1
world: nether
regions:
  - id: nerve_of_bad
    world: nether
    kind: nerve
    discover:
      method: on_enter
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'nether')
      expect(result.regions.map((r) => r.id)).toEqual([])
    } finally {
      unlinkSync(filePath)
    }
  })

  it('imports kind water with on_enter and derives recipeId none', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'w.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: northern_sea
    world: overworld
    kind: water
    discover:
      method: on_enter
    biomes:
      - biome: cold_ocean
        percentage: 100
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const sea = result.regions.find((r) => r.id === 'northern_sea')
      expect(sea?.kind).toBe('water')
      expect(sea?.discover.method).toBe('on_enter')
      expect(sea?.discover.recipeId).toBe('none')
      expect(sea?.biomes).toEqual([{ biome: 'cold_ocean', percentage: 100 }])
      expect(warn.mock.calls.some((call) => String(call[0]).includes('northern_sea'))).toBe(false)
    } finally {
      warn.mockRestore()
      unlinkSync(filePath)
    }
  })

  it('warns when a water region uses passive', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'w.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: quiet_lake
    world: overworld
    kind: water
    discover:
      method: passive
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const lake = result.regions.find((r) => r.id === 'quiet_lake')
      expect(lake?.discover.method).toBe('passive')
      expect(lake?.discover.recipeId).toBe('none')
      expect(warn.mock.calls.some((call) => String(call[0]).includes('quiet_lake') && String(call[0]).includes('passive'))).toBe(true)
    } finally {
      warn.mockRestore()
      unlinkSync(filePath)
    }
  })

  it('imports coords on village, heart, nerve, and structure', () => {
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'coords.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
structureFamilies:
  ancient_city:
    label: Ancient Cities
    counter: ancient_cities_found
regions:
  - id: cherrybrook
    world: overworld
    kind: village
    discover:
      method: on_enter
    coords:
      x: 224
      z: -848
      y: 99
  - id: heart_of_warriotos
    world: overworld
    kind: heart
    discover:
      method: on_enter
    coords:
      x: 661
      z: -23
      y: 76
  - id: nerve_of_warriotos
    world: overworld
    kind: nerve
    discover:
      method: on_enter
    coords:
      x: -85
      z: -478
      y: 5
  - id: inner_core
    world: overworld
    kind: structure
    structureType: ancient_city
    discover:
      method: on_enter
    coords:
      x: -256
      z: -336
      y: -32
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      expect(result.regions.find((r) => r.id === 'cherrybrook')?.coords).toEqual({
        x: 224,
        y: 99,
        z: -848,
      })
      expect(result.regions.find((r) => r.id === 'heart_of_warriotos')?.coords).toEqual({
        x: 661,
        y: 76,
        z: -23,
      })
      expect(result.regions.find((r) => r.id === 'nerve_of_warriotos')?.coords).toEqual({
        x: -85,
        y: 5,
        z: -478,
      })
      expect(result.regions.find((r) => r.id === 'inner_core')?.coords).toEqual({
        x: -256,
        y: -32,
        z: -336,
      })
    } finally {
      unlinkSync(filePath)
    }
  })

  it('omits invalid coords and keeps region', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'bad-coords.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: bad_coords
    world: overworld
    kind: village
    discover:
      method: on_enter
    coords:
      x: 1
      z: not-a-number
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const village = result.regions.find((r) => r.id === 'bad_coords')
      expect(village?.kind).toBe('village')
      expect(village?.coords).toBeUndefined()
      expect(warn).toHaveBeenCalledWith(
        'Region bad_coords: coords must have numeric x and z, ignoring'
      )
    } finally {
      warn.mockRestore()
      unlinkSync(filePath)
    }
  })

  it('imports AMP item, structure id, and clues', () => {
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'amp.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: heart_of_dradacliff
    world: overworld
    kind: heart
    discover:
      method: on_enter
    activationItem:
      id: spore_blossom
      name: spore blossom
      price: 12
    activationStructure: Lost_Coralreach
    locationClue: |
      Lost Coralreach contains
      the object.
    activationClue: The cyan banner.
  - id: nerve_of_dradacliff
    world: overworld
    kind: nerve
    discover:
      method: on_enter
    activationItem:
      id: tnt
      name: tnt
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const heart = result.regions.find((r) => r.id === 'heart_of_dradacliff')
      expect(heart?.activationItem).toEqual({ id: 'spore_blossom', name: 'spore blossom' })
      expect(heart?.activationStructure).toBe('lost_coralreach')
      expect(heart?.locationClue).toBe('Lost Coralreach contains\nthe object.')
      expect(heart?.activationClue).toBe('The cyan banner.')
      const nerve = result.regions.find((r) => r.id === 'nerve_of_dradacliff')
      expect(nerve?.activationItem).toEqual({ id: 'tnt', name: 'tnt' })
      expect(nerve?.activationStructure).toBeUndefined()
      expect(nerve?.locationClue).toBeUndefined()
    } finally {
      unlinkSync(filePath)
    }
  })

  it('keeps a nether heart structure id when the file has no structure rows', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'nether-heart.yml')
    writeFileSync(
      filePath,
      `format: 1
world: nether
regions:
  - id: heart_of_cinder
    world: nether
    kind: heart
    discover:
      method: on_enter
    activationStructure: basalt_keeps
    locationClue: The keeps hold the key.
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'nether')
      const heart = result.regions.find((r) => r.id === 'heart_of_cinder')
      expect(heart?.world).toBe('nether')
      expect(heart?.activationStructure).toBe('basalt_keeps')
      expect(heart?.locationClue).toBe('The keeps hold the key.')
      expect(result.regions.some((r) => r.kind === 'structure')).toBe(false)
      expect(warn).not.toHaveBeenCalled()
    } finally {
      warn.mockRestore()
      unlinkSync(filePath)
    }
  })

  it('drops invalid AMP fields and keeps the region', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const dir = mkdtempSync(join(tmpdir(), 'regions-meta-'))
    const filePath = join(dir, 'bad-amp.yml')
    writeFileSync(
      filePath,
      `format: 1
world: overworld
regions:
  - id: heart_of_partial
    world: overworld
    kind: heart
    discover:
      method: on_enter
    activationItem:
      id: cauldron
    activationClue: A clue with no item.
    activationStructure: ''
    locationClue: A clue with no structure.
  - id: dradacliff
    world: overworld
    kind: region
    discover:
      method: on_enter
    activationItem:
      id: diamond
      name: diamond
    activationStructure: lost_coralreach
`,
      'utf-8'
    )
    try {
      const result = importRegionsMeta(filePath, 'overworld')
      const heart = result.regions.find((r) => r.id === 'heart_of_partial')
      expect(heart?.kind).toBe('heart')
      expect(heart?.activationItem).toBeUndefined()
      expect(heart?.activationStructure).toBeUndefined()
      expect(heart?.locationClue).toBeUndefined()
      expect(heart?.activationClue).toBeUndefined()
      const region = result.regions.find((r) => r.id === 'dradacliff')
      expect(region?.activationItem).toBeUndefined()
      expect(region?.activationStructure).toBeUndefined()
      expect(warn.mock.calls.map((call) => String(call[0]))).toEqual([
        'Region heart_of_partial: activationItem must have string id and name, ignoring',
        'Region heart_of_partial: activationStructure must be a non-empty string, ignoring',
        'Region heart_of_partial: locationClue requires activationStructure, ignoring',
        'Region heart_of_partial: activationClue requires activationItem, ignoring',
        'Region dradacliff: activation fields are only valid on heart, nerve, and soul, ignoring',
      ])
    } finally {
      warn.mockRestore()
      unlinkSync(filePath)
    }
  })
})

describe('parseRegionCoords', () => {
  it('returns coords without y when y is omitted', () => {
    expect(parseRegionCoords('test', 'village', { x: 10, z: -20 })).toEqual({ x: 10, z: -20 })
  })
})
