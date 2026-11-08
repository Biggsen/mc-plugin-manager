const yaml = require('yaml')

import type { StructureFamiliesMap } from './shared/milestoneTiers'
import type { RegionRecord } from './types'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

export interface ExplorationTotal {
  total: number
}

export interface ExplorationStructureTotal {
  name: string
  short?: string
  total: number
}

export interface ExplorationTotals {
  overworld: {
    regions: ExplorationTotal
    villages: ExplorationTotal
    hearts: ExplorationTotal
    nerves: ExplorationTotal
    souls: ExplorationTotal
    water_regions: ExplorationTotal
    structures?: Record<string, ExplorationStructureTotal>
  }
  nether: {
    regions: ExplorationTotal
    hearts: ExplorationTotal
  }
}

function isCounted(region: RegionRecord): boolean {
  if (region.kind === 'system') return false
  if (region.world !== 'overworld' && region.world !== 'nether') return false
  if (region.kind === 'water') {
    return region.world === 'overworld' && region.discover.method === 'on_enter'
  }
  if (region.discover.method === 'on_enter') return true
  // The start region is recorded on first join and belongs in regions.total.
  return region.discover.method === 'first_join' && region.kind === 'region'
}

function structureKey(raw: string): string | null {
  const key = raw.trim().toLowerCase()
  if (!key || /\s/.test(key)) return null
  return key
}

function labelFor(families: StructureFamiliesMap | undefined, key: string): string {
  const labels = new Set<string>()
  if (families) {
    for (const [rawKey, entry] of Object.entries(families)) {
      if (structureKey(rawKey) !== key) continue
      const label = entry.label?.trim() ?? ''
      if (label) labels.add(label)
    }
  }
  if (labels.size === 1) return [...labels][0]
  if (labels.size === 0) {
    throw new Error(`Exploration totals: structure type "${key}" has no label`)
  }
  throw new Error(`Exploration totals: structure type "${key}" has more than one label`)
}

function shortFor(families: StructureFamiliesMap | undefined, key: string): string | undefined {
  const shorts = new Set<string>()
  if (families) {
    for (const [rawKey, entry] of Object.entries(families)) {
      if (structureKey(rawKey) !== key) continue
      const short = entry.shortLabel?.trim() ?? ''
      if (short) shorts.add(short)
    }
  }
  if (shorts.size === 0) return undefined
  if (shorts.size === 1) return [...shorts][0]
  throw new Error(`Exploration totals: structure type "${key}" has more than one short label`)
}

/**
 * Count imported world meta into the ExplorationCore totals document.
 * `discover.method` is applied here. The plugin does not interpret it.
 */
export function buildExplorationTotals(
  regions: RegionRecord[],
  structureFamilies?: StructureFamiliesMap
): ExplorationTotals {
  const overworld = {
    regions: 0,
    villages: 0,
    hearts: 0,
    nerves: 0,
    souls: 0,
    waterRegions: 0,
  }
  const nether = {
    regions: 0,
    hearts: 0,
  }
  const structures = new Map<string, number>()

  for (const region of regions) {
    if (!isCounted(region)) continue

    if (region.kind === 'structure') {
      if (region.world !== 'overworld') continue
      const key = structureKey(region.structureType ?? '')
      if (!key) {
        throw new Error(
          `Exploration totals: structure "${region.id}" has an empty or spaced structure type`
        )
      }
      structures.set(key, (structures.get(key) ?? 0) + 1)
      continue
    }

    if (region.world === 'overworld') {
      if (region.kind === 'region') overworld.regions += 1
      else if (region.kind === 'village') overworld.villages += 1
      else if (region.kind === 'heart') overworld.hearts += 1
      else if (region.kind === 'nerve') overworld.nerves += 1
      else if (region.kind === 'soul') overworld.souls += 1
      else if (region.kind === 'water') overworld.waterRegions += 1
      continue
    }

    if (region.kind === 'region') nether.regions += 1
    else if (region.kind === 'heart') nether.hearts += 1
  }

  const structureEntries = [...structures.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  const structureTotals: Record<string, ExplorationStructureTotal> = {}
  for (const [key, total] of structureEntries) {
    if (total < 1) continue
    const name = labelFor(structureFamilies, key)
    const short = shortFor(structureFamilies, key)
    structureTotals[key] = short ? { name, short, total } : { name, total }
  }

  return {
    overworld: {
      regions: { total: overworld.regions },
      villages: { total: overworld.villages },
      hearts: { total: overworld.hearts },
      nerves: { total: overworld.nerves },
      souls: { total: overworld.souls },
      water_regions: { total: overworld.waterRegions },
      ...(Object.keys(structureTotals).length > 0 ? { structures: structureTotals } : {}),
    },
    nether: {
      regions: { total: nether.regions },
      hearts: { total: nether.hearts },
    },
  }
}

export function renderExplorationTotalsYaml(totals: ExplorationTotals): string {
  const text = yaml.stringify(totals, YAML_STRINGIFY_OPTIONS)
  return text.endsWith('\n') ? text : `${text}\n`
}
