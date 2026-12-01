import { describe, expect, it } from 'vitest'
import type { OnboardingConfig, RegionRecord } from '../types'
import {
  buildRegionsMetaImportReport,
  summarizeRegionsMetaImport,
} from './regionsMetaDiff'

function region(partial: Partial<RegionRecord> & Pick<RegionRecord, 'id'>): RegionRecord {
  const { discover, ...rest } = partial
  return {
    world: 'overworld',
    kind: 'region',
    ...rest,
    discover: { method: 'on_enter', recipeId: 'region', ...discover },
  }
}

const onboarding: OnboardingConfig = {
  startRegionId: 'spawn',
  teleport: { world: 'world', x: 0, y: 64, z: 0 },
}

describe('buildRegionsMetaImportReport', () => {
  it('treats a first import as all added', () => {
    const report = buildRegionsMetaImportReport({
      existingRegions: [],
      incomingRegions: [region({ id: 'plains' }), region({ id: 'desert' })],
    })
    expect(report.added).toEqual(['desert', 'plains'])
    expect(report.removed).toEqual([])
    expect(report.changed).toEqual([])
    expect(report.unchanged).toBe(0)
    expect(summarizeRegionsMetaImport(report)).toBe('2 regions added.')
  })

  it('reports added, removed, changed fields, and unchanged', () => {
    const report = buildRegionsMetaImportReport({
      existingRegions: [
        region({ id: 'plains', description: 'old' }),
        region({ id: 'gone' }),
        region({ id: 'still', coords: { x: 1, z: 2 } }),
      ],
      incomingRegions: [
        region({ id: 'plains', description: 'new', coords: { x: 3, y: 4, z: 5 } }),
        region({ id: 'still', coords: { x: 1, z: 2 } }),
        region({ id: 'fresh' }),
      ],
    })
    expect(report.added).toEqual(['fresh'])
    expect(report.removed).toEqual(['gone'])
    expect(report.changed).toEqual([{ id: 'plains', fields: ['description', 'coords'] }])
    expect(report.unchanged).toBe(1)
    expect(summarizeRegionsMetaImport(report)).toBe('1 added, 1 removed, 1 changed, 1 unchanged.')
  })

  it('ignores object key order when biomes match', () => {
    const report = buildRegionsMetaImportReport({
      existingRegions: [region({ id: 'woods', biomes: [{ percentage: 100, biome: 'forest' }] })],
      incomingRegions: [region({ id: 'woods', biomes: [{ biome: 'forest', percentage: 100 }] })],
    })
    expect(report.changed).toEqual([])
    expect(report.unchanged).toBe(1)
    expect(summarizeRegionsMetaImport(report)).toBe('No region changes.')
  })

  it('reports AMP field changes', () => {
    const report = buildRegionsMetaImportReport({
      existingRegions: [
        region({
          id: 'heart_of_dradacliff',
          kind: 'heart',
          activationItem: { id: 'tnt', name: 'tnt' },
          activationStructure: 'old_ruin',
        }),
      ],
      incomingRegions: [
        region({
          id: 'heart_of_dradacliff',
          kind: 'heart',
          activationItem: { id: 'spore_blossom', name: 'spore blossom' },
          activationStructure: 'lost_coralreach',
          locationClue: 'Look seaward.',
          activationClue: 'The cyan banner.',
        }),
      ],
    })
    expect(report.changed).toEqual([
      {
        id: 'heart_of_dradacliff',
        fields: ['activation item', 'activation structure', 'location clue', 'activation clue'],
      },
    ])
  })

  it('keeps anchors on surviving regions and notes cleared lore overrides', () => {
    const report = buildRegionsMetaImportReport({
      existingRegions: [
        region({ id: 'kept', loreBookAnchors: ['page one'], loreBookDescription: 'edited' }),
        region({ id: 'dropped', loreBookAnchors: ['lost'], loreBookDescription: 'gone too' }),
      ],
      incomingRegions: [region({ id: 'kept' })],
    })
    expect(report.loreBookAnchorsKept).toEqual(['kept'])
    expect(report.loreBookDescriptionsCleared).toEqual(['kept'])
    expect(report.removed).toEqual(['dropped'])
  })

  it('reports spawn, onboarding, bands, and families that the merge would write', () => {
    const report = buildRegionsMetaImportReport({
      existingRegions: [],
      incomingRegions: [],
      existingSpawnCenter: { world: 'world', x: 0, y: 64, z: 0 },
      incomingSpawnCenter: { world: 'world', x: 10, y: 70, z: -4 },
      existingOnboarding: onboarding,
      incomingOnboarding: {
        startRegionId: 'wilds',
        teleport: { world: 'world', x: 10, y: 70, z: -4, yaw: 90 },
      },
      existingLevelledMobs: {
        villageBandStrategy: 'nearest',
        regionBands: { desert: 'low', untouched: 'mid' },
      },
      incomingLevelledMobs: {
        villageBandStrategy: 'containing',
        regionBands: { desert: 'high', nether: 'mid' },
      },
      existingStructureFamilies: { watchtower: { label: 'Watchtower', counter: 'wt' } },
      incomingStructureFamilies: {
        watchtower: { label: 'Tower', shortLabel: 'Tower', counter: 'wt' },
        bastion: { label: 'Bastion', counter: 'bas' },
      },
    })

    expect(report.profile).toEqual([
      { label: 'Spawn center', detail: 'world 0, 64, 0 → world 10, 70, -4' },
      { label: 'Start region', detail: 'spawn → wilds' },
      { label: 'Teleport', detail: 'world 0, 64, 0 → world 10, 70, -4 yaw 90' },
      { label: 'Village band strategy', detail: 'nearest → containing' },
      { label: 'Region band desert', detail: 'low → high' },
      { label: 'Region band nether', detail: 'added (mid)' },
      { label: 'Structure family bastion', detail: 'added' },
      { label: 'Structure family watchtower', detail: 'label Watchtower → Tower, short label (none) → Tower' },
    ])
  })

  it('skips profile fields the import does not supply', () => {
    const report = buildRegionsMetaImportReport({
      existingRegions: [region({ id: 'plains' })],
      incomingRegions: [region({ id: 'plains' })],
      existingSpawnCenter: { world: 'world', x: 0, z: 0 },
      existingLevelledMobs: { regionBands: { desert: 'low' } },
      existingStructureFamilies: { watchtower: { label: 'Watchtower', counter: 'wt' } },
    })
    expect(report.profile).toEqual([])
    expect(summarizeRegionsMetaImport(report)).toBe('No region changes.')
  })
})
