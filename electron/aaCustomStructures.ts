import type { AAMilestoneCategorySlots, RegionRecord } from './types'
import { toRomanLevel } from './shared/ceRewardTokens'
import {
  appendLegendAlertExecute,
  applyMilestoneRewardToEntry,
  ensureRewardCommandDisplayFromCeCalls,
} from './aaMerge'

const STRUCTURE_SET_DIFFICULTY: Record<string, number> = {
  pillager_outpost: 1.0,
  shipwreck: 1.0,
  desert_pyramid: 1.1,
  desert_well: 1.2,
  buried_treasure: 1.35,
  jungle_temple: 1.5,
  ocean_ruin: 1.0,
  igloo: 1.8,
  trail_ruins: 2.0,
  swamp_hut: 1.35,
  woodland_mansion: 2.75,
  ancient_city: 3.5,
  ruined_portal: 1.0,
}

const STRUCTURE_SET_XP_BASE = 250
const STRUCTURE_SET_CLAIM_BLOCKS_BASE = 20

function getStructureSetDifficulty(structureType: string): number {
  if (!(structureType in STRUCTURE_SET_DIFFICULTY)) {
    throw new Error(`Unknown structure type: ${structureType}`)
  }
  return STRUCTURE_SET_DIFFICULTY[structureType]
}

function calculateStructureSetXP(structureType: string, quantity: number): number {
  if (quantity <= 0) return 0
  const difficulty = getStructureSetDifficulty(structureType)
  const xp = STRUCTURE_SET_XP_BASE * difficulty * Math.sqrt(quantity)
  return Math.round(xp)
}

function calculateStructureSetClaimBlocks(structureType: string, quantity: number): number {
  if (quantity <= 0) return 0
  const difficulty = getStructureSetDifficulty(structureType)
  const blocks = STRUCTURE_SET_CLAIM_BLOCKS_BASE * difficulty * Math.sqrt(quantity)
  return Math.round(blocks)
}

/**
 * DisplayName for structure POI commands: title case each segment of structureType (singular phrase base).
 */
export function structureTypeToSingularTitle(structureType: string): string {
  const singularOverrides: Record<string, string> = {
    trail_ruins: 'Trail Ruin',
  }
  if (singularOverrides[structureType]) {
    return singularOverrides[structureType]
  }
  return structureType
    .split('_')
    .map((seg) => seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase())
    .join(' ')
}

export type StructureFamiliesMap = Record<string, { label: string; counter: string }>

type StructuresFoundSource = 'ten' | 'quarter' | 'half' | 'threeQuarter' | 'all'

const STRUCTURES_FOUND_PRIORITY: Record<StructuresFoundSource, number> = {
  ten: 1,
  quarter: 2,
  half: 3,
  threeQuarter: 4,
  all: 5,
}

const STRUCTURES_FOUND_SEGMENT_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['Wanderer', 'Scout'],
  ['Pathfinder', 'Wayfarer'],
  ['Pioneer', 'Outrider'],
  ['Chronicler', 'Cartographer'],
]

function structuresFoundMilestoneBounds(total: number): { quarter: number; half: number; threeQuarter: number } {
  return {
    quarter: Math.max(1, Math.ceil(total * 0.25)),
    half: Math.floor(total / 2),
    threeQuarter: Math.max(1, Math.ceil(total * 0.75)),
  }
}

function structuresFoundTenSegmentIndex(
  value: number,
  bounds: { quarter: number; half: number; threeQuarter: number; all: number }
): number {
  if (value < bounds.quarter) return 0
  if (value < bounds.half) return 1
  if (value < bounds.threeQuarter) return 2
  return 3
}

/** Tier values and template source for Custom.structures_found (named milestones beat every-10 on collision). */
export function structuresFoundTierSpecs(
  total: number
): Array<{ value: number; source: StructuresFoundSource }> {
  if (total <= 0) return []
  const best = new Map<number, StructuresFoundSource>()
  const set = (v: number, src: StructuresFoundSource) => {
    if (v <= 0 || v > total) return
    const prev = best.get(v)
    if (!prev || STRUCTURES_FOUND_PRIORITY[src] > STRUCTURES_FOUND_PRIORITY[prev]) {
      best.set(v, src)
    }
  }

  set(total, 'all')
  const halfTh = Math.floor(total / 2)
  if (halfTh > 0 && halfTh < total) set(halfTh, 'half')
  const quarterTh = Math.max(1, Math.ceil(total * 0.25))
  if (quarterTh < total) set(quarterTh, 'quarter')
  const threeQuarterTh = Math.max(1, Math.ceil(total * 0.75))
  if (threeQuarterTh < total) set(threeQuarterTh, 'threeQuarter')

  for (let k = 10; k < total; k += 10) {
    set(k, 'ten')
  }

  return [...best.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([value, source]) => ({ value, source }))
}

function buildStructuresFoundTenDisplayNames(total: number): Map<number, string> {
  const result = new Map<number, string>()
  if (total <= 0) return result

  const bounds = { ...structuresFoundMilestoneBounds(total), all: total }
  const tenValues = structuresFoundTierSpecs(total)
    .filter((s) => s.source === 'ten')
    .map((s) => s.value)

  const bySeg: number[][] = [[], [], [], []]
  for (const v of tenValues) {
    bySeg[structuresFoundTenSegmentIndex(v, bounds)].push(v)
  }

  for (let seg = 0; seg < 4; seg++) {
    const sorted = bySeg[seg].sort((a, b) => a - b)
    const m = sorted.length
    if (m === 0) continue
    const pair = STRUCTURES_FOUND_SEGMENT_PAIRS[Math.min(seg, STRUCTURES_FOUND_SEGMENT_PAIRS.length - 1)]
    const nFirst = Math.ceil(m / 2)
    for (let idx = 0; idx < m; idx++) {
      const rank = idx < nFirst ? pair[0] : pair[1]
      const level = idx < nFirst ? idx + 1 : idx - nFirst + 1
      result.set(sorted[idx], `Structure ${rank} ${toRomanLevel(level)}`)
    }
  }

  return result
}

/** Exported for tests. */
export function structuresFoundTenDisplayNames(total: number): Record<number, string> {
  return Object.fromEntries(buildStructuresFoundTenDisplayNames(total))
}

function pickStructuresFoundTemplateEntry(
  templateCategory: Record<string, any>,
  value: number,
  source: StructuresFoundSource
): any {
  if (source === 'quarter' && templateCategory._quarter) return templateCategory._quarter
  if (source === 'half' && templateCategory._half) return templateCategory._half
  if (source === 'threeQuarter' && templateCategory._threeQuarter) return templateCategory._threeQuarter
  if (source === 'all' && templateCategory._all) return templateCategory._all

  const numericKeys = Object.keys(templateCategory)
    .filter(k => !Number.isNaN(Number(k)))
    .map(Number)
    .sort((a, b) => a - b)
  if (numericKeys.length === 0) {
    return (
      templateCategory._all ??
      templateCategory._threeQuarter ??
      templateCategory._half ??
      templateCategory._quarter
    )
  }
  const key = numericKeys.includes(value)
    ? value
    : numericKeys.reduce((prev, curr) =>
        Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev
      )
  return templateCategory[key]
}

export function generateStructuresFoundCustom(
  templateCategory: Record<string, any>,
  total: number,
  milestoneSlots?: AAMilestoneCategorySlots
): { [tier: number]: any } | null {
  if (total <= 0 || !templateCategory || typeof templateCategory !== 'object') return null

  const specs = structuresFoundTierSpecs(total)
  if (specs.length === 0) return null

  const result: { [tier: number]: any } = {}
  const categoryName = 'structures_found'
  const tenDisplayNames = buildStructuresFoundTenDisplayNames(total)
  const milestoneBounds = { ...structuresFoundMilestoneBounds(total), all: total }

  for (const { value, source } of specs) {
    const templateEntry = pickStructuresFoundTemplateEntry(templateCategory, value, source)
    if (!templateEntry) continue

    const entry = JSON.parse(JSON.stringify(templateEntry))
    entry.Name = `${categoryName}_${value}`

    if (source === 'ten') {
      const claim = 100
      entry.Reward = {
        Command: {
          Execute: [`acb PLAYER +${claim}`],
          Display: `${claim} claimblocks`,
        },
      }
    } else {
      const role =
        source === 'quarter'
          ? 'quarter'
          : source === 'half'
            ? 'half'
            : source === 'threeQuarter'
              ? 'threeQuarter'
              : 'all'
      const librarySlot = milestoneSlots?.[role]
      if (librarySlot) {
        applyMilestoneRewardToEntry(entry, librarySlot)
      } else {
        const claim = source === 'all' ? 500 : 200
        entry.Reward = {
          Command: {
            Execute: [`acb PLAYER +${claim}`],
            Display: `${claim} claimblocks`,
          },
        }
        ensureRewardCommandDisplayFromCeCalls(entry)
        appendLegendAlertExecute(entry)
      }
    }

    if (source === 'ten') {
      entry.Message = `You found ${value} structures!`
      entry.DisplayName = tenDisplayNames.get(value) ?? `Structure Wanderer ${toRomanLevel(1)}`
      entry.Type =
        structuresFoundTenSegmentIndex(value, milestoneBounds) === 0 ? 'normal' : 'rare'
    } else if (source === 'quarter') {
      entry.Message = 'You found a quarter of all structures!'
      entry.DisplayName = 'Structure Seeker'
      entry.Type = 'rare'
    } else if (source === 'half') {
      entry.Message = 'You found half of all structures!'
      entry.DisplayName = 'Structure Trailblazer'
      entry.Type = 'rare'
    } else if (source === 'threeQuarter') {
      entry.Message = 'You found three quarters of all structures!'
      entry.DisplayName = 'Structure Vanguard'
      entry.Type = 'rare'
    } else {
      entry.Message = 'You found every structure!'
      entry.DisplayName = 'Structure Legend'
      entry.Type = 'rare'
    }

    if (source === 'ten') {
      ensureRewardCommandDisplayFromCeCalls(entry)
      appendLegendAlertExecute(entry)
    }
    result[value] = entry
  }

  return Object.keys(result).length > 0 ? result : null
}

function countStructureTotalsByType(regions: RegionRecord[]): Record<string, number> {
  const byType: Record<string, number> = {}
  for (const r of regions) {
    if (r.kind !== 'structure' || r.discover.method === 'disabled') continue
    const t = r.structureType
    if (!t) continue
    byType[t] = (byType[t] ?? 0) + 1
  }
  return byType
}

export function countStructureSites(regions: RegionRecord[]): number {
  let n = 0
  for (const r of regions) {
    if (r.kind === 'structure' && r.discover.method !== 'disabled') n += 1
  }
  return n
}

export function warnStructureFamiliesMismatch(
  regions: RegionRecord[],
  structureFamilies?: StructureFamiliesMap
): void {
  const orphans = regions.filter(
    (r) =>
      r.kind === 'structure' &&
      r.discover.method !== 'disabled' &&
      r.structureType &&
      (!structureFamilies || !structureFamilies[r.structureType])
  )
  if (orphans.length > 0) {
    console.warn(
      `[AA] ${orphans.length} structure region(s) have no matching regionsMeta.structureFamilies entry; skipping Custom/commands for those families.`
    )
  }
}

export function generateStructureFamilyCustom(
  regions: RegionRecord[],
  structureFamilies: StructureFamiliesMap
): { [category: string]: { [tier: number]: any } } {
  const result: { [category: string]: { [tier: number]: any } } = {}
  const byType = countStructureTotalsByType(regions)
  for (const structureType of Object.keys(byType).sort()) {
    const n = byType[structureType]
    if (n <= 0) continue
    const fam = structureFamilies[structureType]
    if (!fam?.counter || !fam.label) continue
    const { counter, label } = fam
    const singularLabel = structureTypeToSingularTitle(structureType)
    const setXp = calculateStructureSetXP(structureType, n)
    const setClaimBlocks = calculateStructureSetClaimBlocks(structureType, n)
    const structureEntry: Record<string, unknown> = {
      Message: `All ${label} Found!`,
      Name: `${counter}_${n}`,
      DisplayName: `${singularLabel} Legend`,
      Type: 'normal',
      Reward: {
        Experience: setXp,
        Command: {
          Execute: [`acb PLAYER +${setClaimBlocks}`],
          Display: `${setClaimBlocks} claimblocks`,
        },
      },
    }
    appendLegendAlertExecute(structureEntry)
    result[counter] = { [n]: structureEntry }
  }
  return result
}
