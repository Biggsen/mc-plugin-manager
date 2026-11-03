import { describe, expect, it } from 'vitest'
const yaml = require('yaml')

import { renderStructureCountersYaml } from './structureCounters'

describe('renderStructureCountersYaml', () => {
  it('writes each family sorted by structure type', () => {
    const text = renderStructureCountersYaml({
      shipwreck: { label: 'Shipwrecks', counter: 'shipwrecks_found' },
      ancient_city: { label: 'Ancient Cities', counter: 'ancient_cities_found' },
      ocean_monument: { label: 'Ocean Monuments', counter: 'ocean_monuments_found' },
    })

    expect(text).toBe(
      [
        '# Structure type, then the counter name used by milestones and placeholders.',
        'structures:',
        '  ancient_city: ancient_cities_found',
        '  ocean_monument: ocean_monuments_found',
        '  shipwreck: shipwrecks_found',
        '',
      ].join('\n')
    )
    expect(yaml.parse(text).structures).toEqual({
      ancient_city: 'ancient_cities_found',
      ocean_monument: 'ocean_monuments_found',
      shipwreck: 'shipwrecks_found',
    })
  })

  it('writes an empty structures map when no families are stored', () => {
    const text = renderStructureCountersYaml(undefined)
    expect(text).toContain('structures: {}\n')
    expect(yaml.parse(text).structures).toEqual({})
    expect(yaml.parse(renderStructureCountersYaml({})).structures).toEqual({})
  })

  it('refuses a counter used by two structure types', () => {
    expect(() =>
      renderStructureCountersYaml({
        ancient_city: { label: 'Ancient Cities', counter: 'ancient_cities_found' },
        desert_well: { label: 'Desert Wells', counter: 'ancient_cities_found' },
      })
    ).toThrow(/used by both/)
  })

  it('refuses a main discovery counter', () => {
    expect(() =>
      renderStructureCountersYaml({
        ancient_city: { label: 'Ancient Cities', counter: 'structures_found' },
      })
    ).toThrow(/main discovery counter/)
  })

  it('refuses a structure type or counter that is not a lowercase token', () => {
    expect(() =>
      renderStructureCountersYaml({
        'Ancient City': { label: 'Ancient Cities', counter: 'ancient_cities_found' },
      })
    ).toThrow(/structure type/)
    expect(() =>
      renderStructureCountersYaml({
        ancient_city: { label: 'Ancient Cities', counter: 'Ancient Cities' },
      })
    ).toThrow(/counter for/)
  })
})
