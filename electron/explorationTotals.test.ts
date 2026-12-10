import { describe, expect, it } from 'vitest'
const yaml = require('yaml')

import { buildExplorationTotals, renderExplorationTotalsYaml } from './explorationTotals'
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

const families = {
  ocean_ruin: { label: 'Ocean Ruins', shortLabel: 'Ruins', counter: 'ocean_ruins' },
  Ancient_City: { label: 'Ancient Cities', counter: 'ancient_cities' },
}

describe('buildExplorationTotals', () => {
  it('counts on_enter sites and the first_join start region', () => {
    const totals = buildExplorationTotals([
      region({ id: 'sakonotur', kind: 'region', discover: { method: 'first_join', recipeId: 'region' } }),
      region({ id: 'monkvos', kind: 'region' }),
      region({ id: 'cherrybrook', kind: 'village', discover: { method: 'on_enter', recipeId: 'village' } }),
      region({ id: 'heart_of_monkvos', kind: 'heart', discover: { method: 'on_enter', recipeId: 'heart' } }),
      region({ id: 'nerve_of_monkvos', kind: 'nerve', discover: { method: 'on_enter', recipeId: 'nerve' } }),
      region({ id: 'soul_of_monkvos', kind: 'soul', discover: { method: 'on_enter', recipeId: 'soul' } }),
      region({
        id: 'nether_waste',
        kind: 'region',
        world: 'nether',
        discover: { method: 'on_enter', recipeId: 'nether_region' },
      }),
      region({
        id: 'heart_of_nether',
        kind: 'heart',
        world: 'nether',
        discover: { method: 'on_enter', recipeId: 'nether_heart' },
      }),
    ])

    expect(totals.overworld.regions.total).toBe(2)
    expect(totals.overworld.villages.total).toBe(1)
    expect(totals.overworld.hearts.total).toBe(1)
    expect(totals.overworld.nerves.total).toBe(1)
    expect(totals.overworld.souls.total).toBe(1)
    expect(totals.nether.regions.total).toBe(1)
    expect(totals.nether.hearts.total).toBe(1)
    expect(totals.overworld.structures).toBeUndefined()
    expect(totals.nether).not.toHaveProperty('villages')
    expect(totals.nether).not.toHaveProperty('structures')
  })

  it('counts on_enter water as water_regions and leaves land regions unchanged', () => {
    const totals = buildExplorationTotals([
      region({ id: 'monkvos', kind: 'region' }),
      region({ id: 'cold_sea', kind: 'water', discover: { method: 'on_enter', recipeId: 'none' } }),
      region({ id: 'quiet_lake', kind: 'water', discover: { method: 'passive', recipeId: 'none' } }),
    ])

    expect(totals.overworld.regions.total).toBe(1)
    expect(totals.overworld.water_regions.total).toBe(1)
  })

  it('leaves out other methods, system, passive water, and the end', () => {
    const totals = buildExplorationTotals([
      region({ id: 'spawn', kind: 'system', discover: { method: 'disabled', recipeId: 'none' } }),
      region({ id: 'cold_sea', kind: 'water', discover: { method: 'passive', recipeId: 'none' } }),
      region({ id: 'quiet', kind: 'region', discover: { method: 'passive', recipeId: 'region' } }),
      region({ id: 'closed', kind: 'region', discover: { method: 'disabled', recipeId: 'region' } }),
      region({ id: 'end_city', kind: 'region', world: 'end' }),
      region({
        id: 'nether_village',
        kind: 'village',
        world: 'nether',
        discover: { method: 'on_enter', recipeId: 'village' },
      }),
    ])

    expect(totals.overworld.regions.total).toBe(0)
    expect(totals.overworld.water_regions.total).toBe(0)
    expect(totals.overworld.villages.total).toBe(0)
    expect(totals.nether.regions.total).toBe(0)
    expect(totals.nether.hearts.total).toBe(0)
    expect(totals.overworld.structures).toBeUndefined()
  })

  it('groups overworld structures by the stored key and uses the family label', () => {
    const totals = buildExplorationTotals(
      [
        region({ id: 'ruin_b', kind: 'structure', structureType: 'Ocean_Ruin' }),
        region({ id: 'city_a', kind: 'structure', structureType: 'ancient_city' }),
        region({ id: 'ruin_a', kind: 'structure', structureType: ' ocean_ruin ' }),
      ],
      families
    )

    expect(totals.overworld.structures).toEqual({
      ancient_city: { name: 'Ancient Cities', total: 1 },
      ocean_ruin: { name: 'Ocean Ruins', short: 'Ruins', total: 2 },
    })
    expect(JSON.stringify(totals.overworld.structures)).not.toContain('counter')
  })

  it('counts nether structures globally with overworld structures', () => {
    const netherFamilies = {
      bastion: { label: 'Bastions', shortLabel: 'Bastions', counter: 'bastions_found' },
      nether_fortress: { label: 'Nether Fortresses', shortLabel: 'Fortresses', counter: 'nether_fortresses_found' },
      ocean_ruin: { label: 'Ocean Ruins', shortLabel: 'Ruins', counter: 'ocean_ruins' },
    }
    const totals = buildExplorationTotals(
      [
        region({ id: 'bastion_1', kind: 'structure', world: 'nether', structureType: 'bastion' }),
        region({ id: 'fortress_1', kind: 'structure', world: 'nether', structureType: 'nether_fortress' }),
        region({ id: 'ruin_overworld', kind: 'structure', structureType: 'ocean_ruin' }),
      ],
      netherFamilies
    )

    expect(totals.overworld.structures).toEqual({
      bastion: { name: 'Bastions', short: 'Bastions', total: 1 },
      nether_fortress: { name: 'Nether Fortresses', short: 'Fortresses', total: 1 },
      ocean_ruin: { name: 'Ocean Ruins', short: 'Ruins', total: 1 },
    })
  })

  it('rejects a structure type that cannot be a stored key', () => {
    expect(() =>
      buildExplorationTotals([
        region({ id: 'bad', kind: 'structure', structureType: 'ocean ruin' }),
      ])
    ).toThrow(/bad/)
  })

  it('rejects two short labels for one structure type', () => {
    expect(() =>
      buildExplorationTotals(
        [region({ id: 'city', kind: 'structure', structureType: 'ancient_city' })],
        {
          ancient_city: { label: 'Ancient Cities', shortLabel: 'Cities', counter: 'ancient_cities_found' },
          Ancient_City: { label: 'Ancient Cities', shortLabel: 'Ruins', counter: 'ancient_cities_found' },
        }
      )
    ).toThrow(/more than one short label/)
  })

  it('rejects a counted structure with no label', () => {
    expect(() =>
      buildExplorationTotals([
        region({ id: 'well', kind: 'structure', structureType: 'desert_well' }),
      ])
    ).toThrow(/desert_well/)
  })
})

describe('renderExplorationTotalsYaml', () => {
  it('writes integers and keeps structure key order', () => {
    const text = renderExplorationTotalsYaml(
      buildExplorationTotals(
        [
          region({ id: 'ruin', kind: 'structure', structureType: 'ocean_ruin' }),
          region({ id: 'city', kind: 'structure', structureType: 'ancient_city' }),
        ],
        families
      )
    )
    const parsed = yaml.parse(text)
    expect(parsed.overworld.regions.total).toBe(0)
    expect(parsed.overworld.structures.ocean_ruin).toEqual({ name: 'Ocean Ruins', short: 'Ruins', total: 1 })
    expect(parsed.overworld.structures.ancient_city).toEqual({ name: 'Ancient Cities', total: 1 })
    expect(text).toContain('short: Ruins')
    expect(Object.keys(parsed.overworld.structures)).toEqual(['ancient_city', 'ocean_ruin'])
    expect(text.indexOf('ancient_city')).toBeLessThan(text.indexOf('ocean_ruin'))
    expect(text).not.toContain('ocean_ruins')
  })
})
