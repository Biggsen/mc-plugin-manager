import { describe, expect, it } from 'vitest'
const yaml = require('yaml')

import { buildLocationIndex, renderLocationIndexYaml } from './locationIndex'
import type { RegionRecord } from './types'

function region(overrides: Partial<RegionRecord> & Pick<RegionRecord, 'id' | 'kind'>): RegionRecord {
  const { discover, ...rest } = overrides
  return {
    world: 'overworld',
    ...rest,
    discover: {
      method: 'on_enter',
      recipeId: 'region',
      ...discover,
    },
  }
}

describe('buildLocationIndex', () => {
  it('includes disabled and system rows and title-cases the id', () => {
    const index = buildLocationIndex([
      region({
        id: 'spawn',
        kind: 'system',
        discover: { method: 'disabled', recipeId: 'none' },
      }),
      region({
        id: 'closed',
        kind: 'region',
        discover: { method: 'disabled', recipeId: 'region' },
      }),
    ])

    expect(index.world.spawn).toEqual({ kind: 'system', name: 'Spawn' })
    expect(index.world.closed).toEqual({ kind: 'region', name: 'Closed' })
    expect(index.world.spawn).not.toHaveProperty('color')
  })

  it('maps worlds and shares a flat regionBands color across worlds', () => {
    const index = buildLocationIndex(
      [
        region({ id: 'warriotos', kind: 'region' }),
        region({ id: 'cold_sea', kind: 'water', discover: { method: 'passive', recipeId: 'none' } }),
        region({
          id: 'warriotos',
          kind: 'region',
          world: 'nether',
          discover: { method: 'on_enter', recipeId: 'nether_region' },
        }),
        region({ id: 'end_city', kind: 'region', world: 'end' }),
        region({ id: 'cherrybrook', kind: 'village', discover: { method: 'on_enter', recipeId: 'village' } }),
      ],
      { warriotos: 'easy', cold_sea: 'Deadly', cherrybrook: 'hard', end_city: 'nope' }
    )

    expect(index.world.warriotos).toEqual({ kind: 'region', name: 'Warriotos', color: '&a', difficulty: 1 })
    expect(index.world.cold_sea).toEqual({ kind: 'water', name: 'Cold Sea', color: '&4', difficulty: 5 })
    expect(index.world_nether.warriotos).toEqual({ kind: 'region', name: 'Warriotos', color: '&a', difficulty: 1 })
    expect(index.world_the_end.end_city).toEqual({ kind: 'region', name: 'End City' })
    expect(index.world_the_end.end_city).not.toHaveProperty('difficulty')
    expect(index.world.cherrybrook).toEqual({ kind: 'village', name: 'Cherrybrook' })
    expect(index.world.cherrybrook).not.toHaveProperty('color')
    expect(index.world.cherrybrook).not.toHaveProperty('difficulty')
  })

  it('uses displayNameOverride and sorts world and region keys', () => {
    const index = buildLocationIndex([
      region({ id: 'zeta', kind: 'heart', discover: { method: 'on_enter', recipeId: 'heart' } }),
      region({
        id: 'alpha',
        kind: 'structure',
        discover: { method: 'on_enter', recipeId: 'none', displayNameOverride: 'Inner Core' },
      }),
      region({
        id: 'ash',
        kind: 'region',
        world: 'nether',
        discover: { method: 'on_enter', recipeId: 'nether_region' },
      }),
    ])

    expect(Object.keys(index)).toEqual(['world', 'world_nether'])
    expect(Object.keys(index.world)).toEqual(['alpha', 'zeta'])
    expect(index.world.alpha.name).toBe('Inner Core')
    expect(index.world.zeta).toEqual({ kind: 'heart', name: 'Zeta' })
  })
})

describe('renderLocationIndexYaml', () => {
  it('round-trips color codes as strings', () => {
    const text = renderLocationIndexYaml(
      buildLocationIndex([region({ id: 'warriotos', kind: 'region' })], { warriotos: 'normal' })
    )
    expect(text.endsWith('\n')).toBe(true)
    expect(yaml.parse(text)).toEqual({
      world: {
        warriotos: { kind: 'region', name: 'Warriotos', color: '&e', difficulty: 2 },
      },
    })
  })

  it('renders an empty index', () => {
    expect(yaml.parse(renderLocationIndexYaml(buildLocationIndex([])))).toEqual({})
  })
})
