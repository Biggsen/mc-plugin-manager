const yaml = require('yaml')

import type { RegionRecord } from './types'
import { formatRegionLabel } from './shared/stringFormatters'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

export interface LocationIndexEntry {
  kind: RegionRecord['kind']
  name: string
  color?: string
}

/** Minecraft world folder → region id → location entry. */
export type LocationIndex = Record<string, Record<string, LocationIndexEntry>>

const WORLD_FOLDER: Record<RegionRecord['world'], string> = {
  overworld: 'world',
  nether: 'world_nether',
  end: 'world_the_end',
}

const DIFFICULTY_COLOURS: Record<string, string> = {
  easy: '&a',
  normal: '&e',
  hard: '&6',
  severe: '&c',
  deadly: '&4',
}

/**
 * Lookup of every region the location expansion can resolve.
 * Includes disabled and system rows. Color is only set for region and water
 * rows whose id is in regionBands.
 */
export function buildLocationIndex(
  regions: RegionRecord[],
  regionBands?: Record<string, string>
): LocationIndex {
  const index: LocationIndex = {}
  for (const region of regions) {
    const world = WORLD_FOLDER[region.world]
    if (!index[world]) index[world] = {}
    const entry: LocationIndexEntry = {
      kind: region.kind,
      name: formatRegionLabel(region),
    }
    if (region.kind === 'region' || region.kind === 'water') {
      const difficulty = regionBands?.[region.id]?.trim().toLowerCase()
      const color = difficulty ? DIFFICULTY_COLOURS[difficulty] : undefined
      if (color) entry.color = color
    }
    index[world][region.id] = entry
  }

  const sorted: LocationIndex = {}
  for (const world of Object.keys(index).sort((a, b) => a.localeCompare(b))) {
    const entries = index[world]
    const sortedEntries: Record<string, LocationIndexEntry> = {}
    for (const id of Object.keys(entries).sort((a, b) => a.localeCompare(b))) {
      sortedEntries[id] = entries[id]
    }
    sorted[world] = sortedEntries
  }
  return sorted
}

export function renderLocationIndexYaml(index: LocationIndex): string {
  const text = yaml.stringify(index, YAML_STRINGIFY_OPTIONS)
  return text.endsWith('\n') ? text : `${text}\n`
}
