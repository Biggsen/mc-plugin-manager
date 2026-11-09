import type { RegionRecord } from '../types'

export interface StructureTypeCount {
  structureType: string
  count: number
}

export interface RegionExplorationCounts {
  overworldRegions: number
  overworldHearts: number
  overworldNerves: number
  overworldSouls: number
  netherRegions: number
  netherHearts: number
  villages: number
  total: number
}

export interface RegionTally {
  overworldAll: number
  netherAll: number
  hearts: number
  nerves: number
  villages: number
  regionsOverworld: number
  regionsNether: number
  heartsOverworld: number
  heartsNether: number
  nervesOverworld: number
  soulsOverworld: number
  system: number
  structures: number
  structuresOverworld: number
  structuresNether: number
  water: number
  waterOverworld: number
  /** All regions except system and water (display total). */
  totalRegionsDisplay: number
  exploration: RegionExplorationCounts
  structureByType: Map<string, number>
  structureByTypeOverworld: Map<string, number>
  structureByTypeNether: Map<string, number>
}

export interface RegionCounts {
  overworldRegions: number
  overworldHearts: number
  overworldNerves: number
  overworldSouls: number
  netherRegions: number
  netherHearts: number
  villages: number
  total: number
}

export interface BuildReportRegionCounts {
  overworld: number
  nether: number
  hearts: number
  nerves: number
  villages: number
  regions: number
  system: number
  structures: number
  water: number
}

export interface RegionDisplayStats {
  overworldRegions: number
  overworldVillages: number
  overworldHearts: number
  overworldNerves: number
  overworldSouls: number
  overworldWater: number
  overworldStructures: number
  structureTypesOverworld: StructureTypeCount[]
  netherRegions: number
  netherHearts: number
  netherStructures: number
  structureTypesNether: StructureTypeCount[]
  totalRegions: number
  totalStructures: number
  structureTypesAll: StructureTypeCount[]
}

export interface RegionsByKindCounts {
  villages: number
  regions: number
  /** Overworld water regions. The regions milestone adds these to `regions`. */
  water: number
  hearts: number
  nerves: number
  souls: number
  netherRegions: number
  netherHearts: number
}

function bumpStructureType(map: Map<string, number>, structureType: string | undefined): void {
  const key = (structureType ?? '').trim() || 'unknown'
  map.set(key, (map.get(key) ?? 0) + 1)
}

function structureMapToSortedArray(map: Map<string, number>): StructureTypeCount[] {
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([structureType, count]) => ({ structureType, count }))
}

/** Single-pass region tallies used by build report, TAB, AA, and UI display. */
export function tallyRegions(regions: RegionRecord[]): RegionTally {
  const exploration: RegionExplorationCounts = {
    overworldRegions: 0,
    overworldHearts: 0,
    overworldNerves: 0,
    overworldSouls: 0,
    netherRegions: 0,
    netherHearts: 0,
    villages: 0,
    total: 0,
  }

  const tally: RegionTally = {
    overworldAll: 0,
    netherAll: 0,
    hearts: 0,
    nerves: 0,
    villages: 0,
    regionsOverworld: 0,
    regionsNether: 0,
    heartsOverworld: 0,
    heartsNether: 0,
    nervesOverworld: 0,
    soulsOverworld: 0,
    system: 0,
    structures: 0,
    structuresOverworld: 0,
    structuresNether: 0,
    water: 0,
    waterOverworld: 0,
    totalRegionsDisplay: 0,
    exploration,
    structureByType: new Map(),
    structureByTypeOverworld: new Map(),
    structureByTypeNether: new Map(),
  }

  for (const region of regions) {
    if (region.world === 'overworld') tally.overworldAll++
    else if (region.world === 'nether') tally.netherAll++

    if (region.kind !== 'system' && region.kind !== 'water') {
      tally.totalRegionsDisplay++
    }

    switch (region.kind) {
      case 'region':
        if (region.world === 'overworld') tally.regionsOverworld++
        else if (region.world === 'nether') tally.regionsNether++
        break
      case 'village':
        tally.villages++
        break
      case 'heart':
        tally.hearts++
        if (region.world === 'overworld') tally.heartsOverworld++
        else if (region.world === 'nether') tally.heartsNether++
        break
      case 'nerve':
        tally.nerves++
        if (region.world === 'overworld') tally.nervesOverworld++
        break
      case 'soul':
        if (region.world === 'overworld') tally.soulsOverworld++
        break
      case 'system':
        tally.system++
        break
      case 'structure':
        tally.structures++
        bumpStructureType(tally.structureByType, region.structureType)
        if (region.world === 'overworld') {
          tally.structuresOverworld++
          bumpStructureType(tally.structureByTypeOverworld, region.structureType)
        } else if (region.world === 'nether') {
          tally.structuresNether++
          bumpStructureType(tally.structureByTypeNether, region.structureType)
        }
        break
      case 'water':
        tally.water++
        if (region.world === 'overworld') tally.waterOverworld++
        break
    }

    if (region.discover.method === 'disabled') continue
    if (region.discover.method === 'passive') continue
    if (region.kind === 'structure') continue
    if (region.kind === 'water') {
      if (region.world === 'overworld' && region.discover.method === 'on_enter') {
        exploration.total++
      }
      continue
    }

    if (region.kind === 'village') {
      exploration.villages++
    } else if (region.kind === 'heart') {
      if (region.world === 'nether') exploration.netherHearts++
      else exploration.overworldHearts++
    } else if (region.kind === 'nerve') {
      if (region.world === 'overworld') exploration.overworldNerves++
    } else if (region.kind === 'soul') {
      if (region.world !== 'overworld') continue
      exploration.overworldSouls++
    } else if (region.kind === 'region') {
      if (region.world === 'nether') exploration.netherRegions++
      else exploration.overworldRegions++
    }
    exploration.total++
  }

  return tally
}

export function toRegionCounts(tally: RegionTally): RegionCounts {
  return { ...tally.exploration }
}

export function toBuildReportRegionCounts(tally: RegionTally): BuildReportRegionCounts {
  return {
    overworld: tally.overworldAll,
    nether: tally.netherAll,
    hearts: tally.hearts,
    nerves: tally.nerves,
    villages: tally.villages,
    regions: tally.regionsOverworld + tally.regionsNether,
    system: tally.system,
    structures: tally.structures,
    water: tally.water,
  }
}

export function toRegionDisplayStats(tally: RegionTally): RegionDisplayStats {
  return {
    overworldRegions: tally.regionsOverworld,
    overworldVillages: tally.villages,
    overworldHearts: tally.heartsOverworld,
    overworldNerves: tally.nervesOverworld,
    overworldSouls: tally.soulsOverworld,
    overworldWater: tally.waterOverworld,
    overworldStructures: tally.structuresOverworld,
    structureTypesOverworld: structureMapToSortedArray(tally.structureByTypeOverworld),
    netherRegions: tally.regionsNether,
    netherHearts: tally.heartsNether,
    netherStructures: tally.structuresNether,
    structureTypesNether: structureMapToSortedArray(tally.structureByTypeNether),
    totalRegions: tally.totalRegionsDisplay,
    totalStructures: tally.structures,
    structureTypesAll: structureMapToSortedArray(tally.structureByType),
  }
}

export function toRegionsByKindCounts(tally: RegionTally): RegionsByKindCounts {
  return {
    villages: tally.villages,
    regions: tally.regionsOverworld,
    water: tally.waterOverworld,
    hearts: tally.heartsOverworld,
    nerves: tally.nervesOverworld,
    souls: tally.soulsOverworld,
    netherRegions: tally.regionsNether,
    netherHearts: tally.heartsNether,
  }
}

export function computeRegionCounts(regions: RegionRecord[]): RegionCounts {
  return toRegionCounts(tallyRegions(regions))
}

export function computeRegionStats(regions: RegionRecord[]): BuildReportRegionCounts {
  return toBuildReportRegionCounts(tallyRegions(regions))
}

export function computeRegionDisplayStats(regions: RegionRecord[]): RegionDisplayStats {
  return toRegionDisplayStats(tallyRegions(regions))
}

export function countRegionsByKind(regions: RegionRecord[]): RegionsByKindCounts {
  return toRegionsByKindCounts(tallyRegions(regions))
}
