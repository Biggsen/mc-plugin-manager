import { describe, expect, it } from 'vitest'
const yaml = require('yaml')

import { buildDetectionSites, renderDetectionSitesYaml } from './detectionSites'
import type { RegionRecord } from './types'

function region(overrides: Partial<RegionRecord> & Pick<RegionRecord, 'id' | 'kind'>): RegionRecord {
  const { discover, ...rest } = overrides
  return {
    world: 'overworld',
    ...rest,
    discover: {
      method: 'on_enter',
      recipeId: 'heart',
      ...discover,
    },
  }
}

describe('buildDetectionSites', () => {
  it('lists overworld hearts and nerves that have whole coordinates', () => {
    const { sites, warnings } = buildDetectionSites([
      region({
        id: 'nerve_of_sakonotur',
        kind: 'nerve',
        coords: { x: 12, y: -15, z: 4 },
      }),
      region({
        id: 'heart_of_zzz',
        kind: 'heart',
        coords: { x: 100, y: 0, z: -200 },
      }),
      region({
        id: 'heart_of_aaa',
        kind: 'heart',
        discover: { method: 'disabled', recipeId: 'heart' },
        coords: { x: 1, y: 2, z: 3 },
      }),
      region({
        id: 'heart_of_nether',
        kind: 'heart',
        world: 'nether',
        coords: { x: 9, y: 9, z: 9 },
      }),
      region({ id: 'widecombe', kind: 'village', coords: { x: 4, y: 5, z: 6 } }),
      region({
        id: 'soul_of_sakonotur',
        kind: 'soul',
        coords: { x: 8, y: 90, z: -4 },
      }),
    ])

    expect(warnings).toEqual([])
    expect(sites).toEqual([
      { id: 'heart_of_aaa', type: 'heart', world: 'overworld', x: 1, y: 2, z: 3 },
      { id: 'heart_of_zzz', type: 'heart', world: 'overworld', x: 100, y: 0, z: -200 },
      { id: 'nerve_of_sakonotur', type: 'nerve', world: 'overworld', x: 12, y: -15, z: 4 },
      { id: 'soul_of_sakonotur', type: 'soul', world: 'overworld', x: 8, y: 90, z: -4 },
    ])
  })

  it('skips an overworld heart or nerve with a missing or fractional coordinate', () => {
    const { sites, warnings } = buildDetectionSites([
      region({ id: 'heart_of_missing', kind: 'heart', coords: { x: 1, z: 2 } }),
      region({ id: 'nerve_of_bare', kind: 'nerve' }),
      region({ id: 'heart_of_fraction', kind: 'heart', coords: { x: 1, y: 90.5, z: 3 } }),
      region({
        id: 'heart_of_end',
        kind: 'heart',
        world: 'end',
        coords: { x: 1, z: 2 },
      }),
    ])

    expect(sites).toEqual([])
    expect(warnings).toEqual([
      'Detection site heart_of_missing: missing coordinates, skipping',
      'Detection site nerve_of_bare: missing coordinates, skipping',
      'Detection site heart_of_fraction: coordinates must be whole numbers, skipping',
    ])
  })
})

describe('renderDetectionSitesYaml', () => {
  it('writes the keys ExplorationCore parses, including an empty list', () => {
    const text = renderDetectionSitesYaml([
      { id: 'heart_of_sakonotur', type: 'heart', world: 'overworld', x: 100, y: 90, z: -200 },
      { id: 'nerve_of_sakonotur', type: 'nerve', world: 'overworld', x: 12, y: -15, z: 4 },
    ])
    expect(yaml.parse(text)).toEqual({
      sites: [
        { id: 'heart_of_sakonotur', type: 'heart', world: 'overworld', x: 100, y: 90, z: -200 },
        { id: 'nerve_of_sakonotur', type: 'nerve', world: 'overworld', x: 12, y: -15, z: 4 },
      ],
    })

    expect(yaml.parse(renderDetectionSitesYaml([]))).toEqual({ sites: [] })
  })
})
