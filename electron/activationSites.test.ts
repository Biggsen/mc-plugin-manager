import { describe, expect, it } from 'vitest'
const yaml = require('yaml')

import { ACTIVATION_ITEM, buildActivationSites, renderActivationSitesYaml } from './activationSites'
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

describe('buildActivationSites', () => {
  it('lists overworld and nether hearts, nerves, and souls, and leaves the other kinds out', () => {
    const sites = buildActivationSites([
      region({ id: 'heart_of_zzz', kind: 'heart' }),
      region({
        id: 'heart_of_nether',
        kind: 'heart',
        world: 'nether',
        discover: { method: 'on_enter', recipeId: 'nether_heart' },
      }),
      region({
        id: 'heart_of_aaa',
        kind: 'heart',
        discover: { method: 'disabled', recipeId: 'heart' },
      }),
      region({
        id: 'soul_of_sakonotur',
        kind: 'soul',
        discover: { method: 'on_enter', recipeId: 'soul' },
      }),
      region({
        id: 'nerve_of_sakonotur',
        kind: 'nerve',
        discover: { method: 'on_enter', recipeId: 'nerve' },
      }),
      region({ id: 'widecombe', kind: 'village' }),
      region({ id: 'heart_of_end', kind: 'heart', world: 'end' }),
      region({ id: 'nerve_of_end', kind: 'nerve', world: 'end', discover: { method: 'on_enter', recipeId: 'nerve' } }),
      region({ id: 'soul_of_end', kind: 'soul', world: 'end', discover: { method: 'on_enter', recipeId: 'soul' } }),
    ])

    expect(sites).toEqual([
      { id: 'heart_of_aaa', type: 'heart', world: 'overworld', item: ACTIVATION_ITEM },
      { id: 'heart_of_nether', type: 'heart', world: 'nether', item: ACTIVATION_ITEM },
      { id: 'heart_of_zzz', type: 'heart', world: 'overworld', item: ACTIVATION_ITEM },
      { id: 'nerve_of_sakonotur', type: 'nerve', world: 'overworld', item: ACTIVATION_ITEM },
      { id: 'soul_of_sakonotur', type: 'soul', world: 'overworld', item: ACTIVATION_ITEM },
    ])
  })

  it('includes a heart that has no coordinates', () => {
    expect(buildActivationSites([region({ id: 'heart_of_bare', kind: 'heart' })])).toEqual([
      { id: 'heart_of_bare', type: 'heart', world: 'overworld', item: ACTIVATION_ITEM },
    ])
  })
})

describe('renderActivationSitesYaml', () => {
  it('writes the header, the world map, and every heart', () => {
    const text = renderActivationSitesYaml([
      { id: 'heart_of_warriotos', type: 'heart', world: 'overworld', item: ACTIVATION_ITEM },
      { id: 'heart_of_nether', type: 'heart', world: 'nether', item: ACTIVATION_ITEM },
      { id: 'nerve_of_sakonotur', type: 'nerve', world: 'overworld', item: ACTIVATION_ITEM },
      { id: 'soul_of_sakonotur', type: 'soul', world: 'overworld', item: ACTIVATION_ITEM },
    ])

    expect(text).toContain('# Vanilla item that activates a discovered Heart, Nerve, or Soul.')
    expect(text).toContain('# Copied once. An existing file is left as it is.')
    expect(text).toContain('# This version acts on type heart, type nerve, and type soul.')
    expect(text).toContain('# A Heart, Nerve, or Soul with no row can be inspected and cannot be activated.')
    expect(yaml.parse(text)).toEqual({
      worlds: { world: 'overworld', world_nether: 'nether' },
      sites: [
        { id: 'heart_of_warriotos', type: 'heart', world: 'overworld', item: 'AMETHYST_SHARD' },
        { id: 'heart_of_nether', type: 'heart', world: 'nether', item: 'AMETHYST_SHARD' },
        { id: 'nerve_of_sakonotur', type: 'nerve', world: 'overworld', item: 'AMETHYST_SHARD' },
        { id: 'soul_of_sakonotur', type: 'soul', world: 'overworld', item: 'AMETHYST_SHARD' },
      ],
    })
  })

  it('keeps the world map when there are no hearts', () => {
    const text = renderActivationSitesYaml([])
    expect(yaml.parse(text)).toEqual({
      worlds: { world: 'overworld', world_nether: 'nether' },
      sites: [],
    })
  })
})
