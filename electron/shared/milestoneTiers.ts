import type { AAMilestoneCategorySlots, RegionRecord } from '../types'
import { claimblocksFromAcbLine } from './claimblocksReward'
import { toRomanLevel } from './ceRewardTokens'
import { computeRegionCounts, countRegionsByKind } from './regionCounts'

type TierMarker = number | 'half' | 'all'

export interface TierTemplate {
  tiers: TierMarker[]
  category: string
}

export interface TierCalculationOptions {
  halfRounding?: 'floor' | 'ceil'
  preserveFixedTiers?: number[]
}

export const VILLAGES_TEMPLATE: TierTemplate = {
  tiers: [1, 10, 20, 30, 40, 50, 60, 'half', 'all'],
  category: 'villages_discovered',
}

export const REGIONS_TEMPLATE: TierTemplate = {
  tiers: [2, 'half', 'all'],
  category: 'regions_discovered',
}

export const HEARTS_TEMPLATE: TierTemplate = {
  tiers: [1, 'half', 'all'],
  category: 'hearts_discovered',
}

export const NERVES_TEMPLATE: TierTemplate = {
  tiers: [1, 'half', 'all'],
  category: 'nerves_discovered',
}

export const NETHER_REGIONS_TEMPLATE: TierTemplate = {
  tiers: [1, 'half', 'all'],
  category: 'nether_regions_discovered',
}

export const NETHER_HEARTS_TEMPLATE: TierTemplate = {
  tiers: [1, 'half', 'all'],
  category: 'nether_hearts_discovered',
}

const HALF_COLLISION_THRESHOLD = 5
const ALL_COLLISION_THRESHOLD = 4

export type MilestoneRole =
  | 'first'
  | 'middle'
  | 'half'
  | 'quarter'
  | 'threeQuarter'
  | 'all'
  | 'ten'

export type MilestoneLibrarySlot = keyof AAMilestoneCategorySlots

export type MilestoneKind = 'exploration' | 'structuresFound' | 'total' | 'family'

export interface MilestoneRewardParts {
  experience?: number
  claimblocks?: number
  items?: string | string[]
  execute: string[]
}

export interface MilestoneRow {
  category: string
  threshold: number
  id: string
  displayName: string
  message: string
  role: MilestoneRole
  kind: MilestoneKind
  aaType?: string
  broadcast?: string
  promotionCommand?: string
  librarySlot?: MilestoneLibrarySlot
  fallbackReward: MilestoneRewardParts
  /** Exploration and structures-found rows clone this. Total and family rows do not. */
  templateEntry?: Record<string, any>
}

export interface MilestoneCategory {
  key: string
  rows: MilestoneRow[]
}

export type StructureFamiliesMap = Record<string, { label: string; counter: string }>

/** Category order of the ExplorationCore milestones document. Family counters follow these. */
export const MILESTONE_CATEGORY_ORDER = [
  'villages_discovered',
  'regions_discovered',
  'hearts_discovered',
  'nerves_discovered',
  'total_discovered',
  'structures_found',
  'nether_regions_discovered',
  'nether_hearts_discovered',
] as const

export function halfCount(total: number, rounding: 'floor' | 'ceil' = 'floor'): number {
  return rounding === 'ceil' ? Math.ceil(total / 2) : Math.floor(total / 2)
}

export function indefiniteArticleFor(displayName: string): 'a' | 'an' {
  const firstWord = displayName.trim().split(/\s+/u)[0]?.toLowerCase() ?? ''
  if (firstWord.length === 0) return 'a'
  return /^[aeiou]/u.test(firstWord) ? 'an' : 'a'
}

/** AACH `say` line. Null when the display name is not a Legend title. */
export function legendAlertSayLine(displayName: string): string | null {
  const name = displayName.trim()
  if (!name || !/\bLegend$/u.test(name)) return null
  const article = indefiniteArticleFor(name)
  return `say §6PLAYER§7 has become ${article} §6${name.toUpperCase()}§7!`
}

export function broadcastFromLegendName(displayName: string): string | undefined {
  const say = legendAlertSayLine(displayName)
  if (!say) return undefined
  return say.replace(/^say\s+/i, '').replace('PLAYER', '{player}')
}

export function librarySlotForRole(role: MilestoneRole): MilestoneLibrarySlot | undefined {
  switch (role) {
    case 'first':
    case 'half':
    case 'all':
    case 'quarter':
    case 'threeQuarter':
      return role
    default:
      return undefined
  }
}

/**
 * Calculate actual tier numbers from a template and total count
 */
export function calculateTiers(
  template: TierTemplate,
  total: number,
  options: TierCalculationOptions = {}
): number[] {
  if (total <= 0) return []

  const half = halfCount(total, options.halfRounding ?? 'floor')

  const resolvedTiers: { value: number; isFixed: boolean }[] = []

  for (const tier of template.tiers) {
    if (tier === 'half') {
      resolvedTiers.push({ value: half, isFixed: false })
    } else if (tier === 'all') {
      resolvedTiers.push({ value: total, isFixed: false })
    } else {
      resolvedTiers.push({ value: tier, isFixed: true })
    }
  }

  let filtered = resolvedTiers.filter((t) => !t.isFixed || t.value < total)

  filtered = filtered.filter((t) => {
    if (!t.isFixed) return true
    if (options.preserveFixedTiers?.includes(t.value)) return true
    if (Math.abs(t.value - half) <= HALF_COLLISION_THRESHOLD) return false
    return true
  })

  const fixedTiers = filtered.filter((t) => t.isFixed)
  if (fixedTiers.length > 0) {
    const highestFixed = Math.max(...fixedTiers.map((t) => t.value))
    if (total - highestFixed <= ALL_COLLISION_THRESHOLD) {
      const indexToRemove = filtered.findIndex((t) => t.isFixed && t.value === highestFixed)
      if (indexToRemove !== -1) {
        filtered.splice(indexToRemove, 1)
      }
    }
  }

  let values = [...new Set(filtered.map((t) => t.value))].sort((a, b) => a - b)

  if (half === total && values.includes(half)) {
    values = values.filter((v) => v === total || v < half)
  }

  if (total >= 1 && values.includes(0)) {
    values = values.filter((v) => v > 0)
  }

  return values
}

function emptyReward(): MilestoneRewardParts {
  return { execute: [] }
}

export function rewardPartsFromAaReward(reward: unknown): MilestoneRewardParts {
  if (!reward || typeof reward !== 'object') return emptyReward()
  const r = reward as Record<string, unknown>
  const parts = emptyReward()
  if (typeof r.Experience === 'number' && Number.isFinite(r.Experience)) {
    parts.experience = r.Experience
  }
  if (typeof r.Item === 'string' && r.Item.trim()) {
    parts.items = r.Item.trim()
  } else if (Array.isArray(r.Item)) {
    const items = r.Item.map(String)
      .map((s) => s.trim())
      .filter(Boolean)
    if (items.length > 0) parts.items = items
  }
  const command = r.Command
  const execute =
    command && typeof command === 'object'
      ? normalizeExecute((command as Record<string, unknown>).Execute)
      : []
  let claimSum = 0
  let sawAcb = false
  for (const line of execute) {
    const amount = claimblocksFromAcbLine(line)
    if (amount != null) {
      claimSum += amount
      sawAcb = true
    } else {
      parts.execute.push(line)
    }
  }
  if (sawAcb) parts.claimblocks = claimSum
  return parts
}

function normalizeExecute(execute: unknown): string[] {
  if (Array.isArray(execute)) return execute.map(String)
  if (typeof execute === 'string') return [execute]
  return []
}

function adjustExplorationMessage(
  message: string,
  tierValue: number,
  categoryName: string,
  isAllTier: boolean,
  isHalfTier: boolean,
  oddCeilHalf: boolean
): string {
  let next = message
  next = next.replace(/\d+ villages/g, `${tierValue} villages`)
  next = next.replace(/\d+ regions/g, `${tierValue} regions`)
  next = next.replace(/\d+ Hearts/g, `${tierValue} Hearts`)
  next = next.replace(/\d+ Nerves/g, `${tierValue} Nerves`)

  if (isAllTier && !next.includes('all')) {
    if (categoryName === 'villages_discovered') {
      next = 'You discovered all the villages!'
    } else if (categoryName === 'regions_discovered') {
      next = 'You discovered all the regions!'
    } else if (categoryName === 'hearts_discovered') {
      next = 'You discovered all the Hearts of regions!'
    } else if (categoryName === 'nerves_discovered') {
      next = 'You discovered all the Nerves of regions!'
    }
  }

  if (isHalfTier && !next.includes('half')) {
    if (categoryName === 'villages_discovered') {
      next = 'You discovered half of all the villages!'
    } else if (categoryName === 'regions_discovered') {
      next = 'You discovered half of all the regions!'
    } else if (categoryName === 'hearts_discovered') {
      next = 'You discovered half of all the Hearts of regions!'
    } else if (categoryName === 'nerves_discovered') {
      next = 'You discovered half of all the Nerves of regions!'
    } else if (categoryName === 'nether_regions_discovered') {
      next = oddCeilHalf
        ? 'You discovered more than half of all Nether regions!'
        : 'You discovered half of all Nether regions!'
    } else if (categoryName === 'nether_hearts_discovered') {
      next = oddCeilHalf
        ? 'You discovered more than half of all Nether Hearts!'
        : 'You discovered half of all Nether Hearts!'
    }
  }

  return next
}

function selectExplorationTemplateEntry(
  templateCategory: Record<string, any>,
  tierValue: number,
  half: number,
  isAllTier: boolean,
  isHalfTier: boolean
): any {
  const hasHalfTemplate = '_half' in templateCategory
  const hasAllTemplate = '_all' in templateCategory
  const numericKeys = Object.keys(templateCategory)
    .filter((k) => !Number.isNaN(Number(k)))
    .map(Number)
    .sort((a, b) => a - b)
  const allTemplateKey = numericKeys.length > 0 ? numericKeys[numericKeys.length - 1] : null
  const middleIndex = Math.floor(numericKeys.length / 2)
  const fallbackHalfKey = numericKeys[middleIndex] ?? numericKeys[0]

  if (isAllTier && hasAllTemplate) return templateCategory['_all']
  if (isHalfTier && hasHalfTemplate) return templateCategory['_half']
  if (isAllTier && allTemplateKey != null) return templateCategory[allTemplateKey]
  if (isHalfTier) {
    const halfKey =
      numericKeys
        .filter((k) => Math.abs(k - half) <= 5)
        .sort((a, b) => Math.abs(a - half) - Math.abs(b - half))[0] ?? fallbackHalfKey
    return templateCategory[halfKey]
  }
  let templateKey = numericKeys.includes(tierValue) ? tierValue : null
  if (templateKey == null && numericKeys.length > 0) {
    templateKey = numericKeys.reduce((prev, curr) =>
      Math.abs(curr - tierValue) < Math.abs(prev - tierValue) ? curr : prev
    )
  }
  return templateKey == null ? undefined : templateCategory[templateKey]
}

export function describeExplorationCategory(
  templateCategory: Record<string, any>,
  calculatedTiers: number[],
  total: number,
  categoryName: string,
  options: TierCalculationOptions = {}
): MilestoneRow[] {
  const rows: MilestoneRow[] = []
  const half = halfCount(total, options.halfRounding ?? 'floor')
  const oddCeilHalf = (options.halfRounding ?? 'floor') === 'ceil' && total % 2 !== 0
  const firstTierValue = calculatedTiers.length > 0 ? calculatedTiers[0] : null

  for (let i = 0; i < calculatedTiers.length; i++) {
    const tierValue = calculatedTiers[i]
    const isAllTier = tierValue === total && i === calculatedTiers.length - 1
    const isHalfTier = tierValue === half && !isAllTier
    const isFirstTier = tierValue === firstTierValue
    const templateEntry = selectExplorationTemplateEntry(
      templateCategory,
      tierValue,
      half,
      isAllTier,
      isHalfTier
    )
    if (!templateEntry) continue

    const role: MilestoneRole = isAllTier ? 'all' : isHalfTier ? 'half' : isFirstTier ? 'first' : 'middle'
    const rawMessage = typeof templateEntry.Message === 'string' ? templateEntry.Message : ''
    const message = rawMessage
      ? adjustExplorationMessage(rawMessage, tierValue, categoryName, isAllTier, isHalfTier, oddCeilHalf)
      : ''
    const displayName = typeof templateEntry.DisplayName === 'string' ? templateEntry.DisplayName : ''

    rows.push({
      category: categoryName,
      threshold: tierValue,
      id: `${categoryName}_${tierValue}`,
      displayName,
      message,
      role,
      kind: 'exploration',
      aaType: typeof templateEntry.Type === 'string' ? templateEntry.Type : undefined,
      broadcast: broadcastFromLegendName(displayName),
      librarySlot: librarySlotForRole(role),
      fallbackReward: rewardPartsFromAaReward(templateEntry.Reward),
      templateEntry,
    })
  }

  return rows
}

const TOTAL_DISCOVERED_PERCENTS = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100] as const

const TOTAL_DISCOVERED_TITLES = [
  'Wanderer',
  'Scout',
  'Seeker',
  'Pathfinder',
  'Wayfarer',
  'Trailblazer',
  'Pioneer',
  'Outrider',
  'Vanguard',
  'Chronicler',
  'Cartographer',
  'Legend',
] as const

export function describeTotalDiscovered(explorationTotal: number, serverName: string): MilestoneRow[] {
  if (explorationTotal <= 0) return []
  if (TOTAL_DISCOVERED_TITLES.length !== TOTAL_DISCOVERED_PERCENTS.length) {
    throw new Error('TOTAL_DISCOVERED_TITLES and TOTAL_DISCOVERED_PERCENTS must match in length')
  }

  let lastGoal = 0
  const rows: MilestoneRow[] = []
  for (let i = 0; i < TOTAL_DISCOVERED_PERCENTS.length; i++) {
    const p = TOTAL_DISCOVERED_PERCENTS[i]
    const title = TOTAL_DISCOVERED_TITLES[i]
    let goal = Math.max(1, Math.ceil((explorationTotal * p) / 100))
    if (goal <= lastGoal) goal = lastGoal + 1
    if (goal > explorationTotal) break

    const article = indefiniteArticleFor(title)
    const broadcast = `§6{player}§7 has become ${article} §6${title.toUpperCase()}§7!`
    rows.push({
      category: 'total_discovered',
      threshold: goal,
      id: `total_discovered_${p}`,
      displayName: title,
      message: `${p}% of ${serverName} explored!`,
      role: 'middle',
      kind: 'total',
      aaType: p < 50 ? 'normal' : 'rare',
      broadcast,
      promotionCommand: 'lp user {player} promote explorer',
      fallbackReward: emptyReward(),
    })
    lastGoal = goal
  }
  return rows
}

export type StructuresFoundSource = 'ten' | 'quarter' | 'half' | 'threeQuarter' | 'all'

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

export function structuresFoundMilestoneBounds(total: number): {
  quarter: number
  half: number
  threeQuarter: number
} {
  return {
    quarter: Math.max(1, Math.ceil(total * 0.25)),
    half: Math.floor(total / 2),
    threeQuarter: Math.max(1, Math.ceil(total * 0.75)),
  }
}

export function structuresFoundTenSegmentIndex(
  value: number,
  bounds: { quarter: number; half: number; threeQuarter: number; all: number }
): number {
  if (value < bounds.quarter) return 0
  if (value < bounds.half) return 1
  if (value < bounds.threeQuarter) return 2
  return 3
}

/** Tier values and template source for structures_found (named milestones beat every-10 on collision). */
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

export function buildStructuresFoundTenDisplayNames(total: number): Map<number, string> {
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
    .filter((k) => !Number.isNaN(Number(k)))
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

function structuresFoundRole(source: StructuresFoundSource): MilestoneRole {
  return source
}

function structuresFoundFallback(source: StructuresFoundSource): MilestoneRewardParts {
  const claimblocks = source === 'ten' ? 100 : source === 'all' ? 500 : 200
  return { claimblocks, execute: [] }
}

export function describeStructuresFound(
  templateCategory: Record<string, any>,
  total: number
): MilestoneRow[] {
  if (total <= 0 || !templateCategory || typeof templateCategory !== 'object') return []
  const specs = structuresFoundTierSpecs(total)
  if (specs.length === 0) return []

  const tenDisplayNames = buildStructuresFoundTenDisplayNames(total)
  const milestoneBounds = { ...structuresFoundMilestoneBounds(total), all: total }
  const rows: MilestoneRow[] = []

  for (const { value, source } of specs) {
    const templateEntry = pickStructuresFoundTemplateEntry(templateCategory, value, source)
    if (!templateEntry) continue
    const role = structuresFoundRole(source)
    let message = ''
    let displayName = ''
    let aaType = 'rare'
    if (source === 'ten') {
      message = `You found ${value} structures!`
      displayName = tenDisplayNames.get(value) ?? `Structure Wanderer ${toRomanLevel(1)}`
      aaType = structuresFoundTenSegmentIndex(value, milestoneBounds) === 0 ? 'normal' : 'rare'
    } else if (source === 'quarter') {
      message = 'You found a quarter of all structures!'
      displayName = 'Structure Seeker'
    } else if (source === 'half') {
      message = 'You found half of all structures!'
      displayName = 'Structure Trailblazer'
    } else if (source === 'threeQuarter') {
      message = 'You found three quarters of all structures!'
      displayName = 'Structure Vanguard'
    } else {
      message = 'You found every structure!'
      displayName = 'Structure Legend'
    }

    rows.push({
      category: 'structures_found',
      threshold: value,
      id: `structures_found_${value}`,
      displayName,
      message,
      role,
      kind: 'structuresFound',
      aaType,
      broadcast: broadcastFromLegendName(displayName),
      librarySlot: librarySlotForRole(role),
      fallbackReward: structuresFoundFallback(source),
      templateEntry,
    })
  }

  return rows
}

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

export function calculateStructureSetXP(structureType: string, quantity: number): number {
  if (quantity <= 0) return 0
  const difficulty = getStructureSetDifficulty(structureType)
  const xp = STRUCTURE_SET_XP_BASE * difficulty * Math.sqrt(quantity)
  return Math.round(xp)
}

export function calculateStructureSetClaimBlocks(structureType: string, quantity: number): number {
  if (quantity <= 0) return 0
  const difficulty = getStructureSetDifficulty(structureType)
  const blocks = STRUCTURE_SET_CLAIM_BLOCKS_BASE * difficulty * Math.sqrt(quantity)
  return Math.round(blocks)
}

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

export function countStructureSites(regions: RegionRecord[]): number {
  let n = 0
  for (const r of regions) {
    if (r.kind === 'structure' && r.discover.method !== 'disabled') n += 1
  }
  return n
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

export function describeStructureFamilies(
  regions: RegionRecord[],
  structureFamilies: StructureFamiliesMap
): MilestoneCategory[] {
  const categories: MilestoneCategory[] = []
  const byType = countStructureTotalsByType(regions)
  for (const structureType of Object.keys(byType).sort()) {
    const n = byType[structureType]
    if (n <= 0) continue
    const fam = structureFamilies[structureType]
    if (!fam?.counter || !fam.label) continue
    const { counter, label } = fam
    const singularLabel = structureTypeToSingularTitle(structureType)
    const displayName = `${singularLabel} Legend`
    const setXp = calculateStructureSetXP(structureType, n)
    const setClaimBlocks = calculateStructureSetClaimBlocks(structureType, n)
    categories.push({
      key: counter,
      rows: [
        {
          category: counter,
          threshold: n,
          id: `${counter}_${n}`,
          displayName,
          message: `All ${label} Found!`,
          role: 'all',
          kind: 'family',
          aaType: 'normal',
          broadcast: broadcastFromLegendName(displayName),
          fallbackReward: { experience: setXp, claimblocks: setClaimBlocks, execute: [] },
        },
      ],
    })
  }
  return categories
}

const EXPLORATION_CATEGORIES: Array<{
  key: (typeof MILESTONE_CATEGORY_ORDER)[number]
  template: TierTemplate
  count: (counts: ReturnType<typeof countRegionsByKind>) => number
  options?: TierCalculationOptions
}> = [
  { key: 'villages_discovered', template: VILLAGES_TEMPLATE, count: (c) => c.villages },
  { key: 'regions_discovered', template: REGIONS_TEMPLATE, count: (c) => c.regions },
  { key: 'hearts_discovered', template: HEARTS_TEMPLATE, count: (c) => c.hearts },
  { key: 'nerves_discovered', template: NERVES_TEMPLATE, count: (c) => c.nerves },
  {
    key: 'nether_regions_discovered',
    template: NETHER_REGIONS_TEMPLATE,
    count: (c) => c.netherRegions,
    options: { halfRounding: 'ceil', preserveFixedTiers: [1] },
  },
  {
    key: 'nether_hearts_discovered',
    template: NETHER_HEARTS_TEMPLATE,
    count: (c) => c.netherHearts,
    options: { halfRounding: 'ceil', preserveFixedTiers: [1] },
  },
]

export function assembleMilestoneCategories(
  regions: RegionRecord[],
  templateConfig: any,
  structureFamilies: StructureFamiliesMap | undefined,
  serverName: string
): MilestoneCategory[] {
  const counts = countRegionsByKind(regions)
  const explorationTotal = computeRegionCounts(regions).total
  const templateCustom = templateConfig?.Custom || {}
  const byKey = new Map<string, MilestoneCategory>()

  for (const spec of EXPLORATION_CATEGORIES) {
    const total = spec.count(counts)
    const templateCategory = templateCustom[spec.key]
    if (total <= 0 || !templateCategory) continue
    const tierOptions: TierCalculationOptions = spec.options ?? {}
    const tiers = calculateTiers(spec.template, total, tierOptions)
    if (tiers.length === 0) continue
    const describeOptions: TierCalculationOptions = spec.options?.halfRounding
      ? { halfRounding: spec.options.halfRounding }
      : {}
    const rows = describeExplorationCategory(templateCategory, tiers, total, spec.key, describeOptions)
    if (rows.length > 0) byKey.set(spec.key, { key: spec.key, rows })
  }

  if (explorationTotal > 0 && templateCustom.total_discovered != null) {
    const rows = describeTotalDiscovered(explorationTotal, serverName)
    if (rows.length > 0) byKey.set('total_discovered', { key: 'total_discovered', rows })
  }

  const structureSitesTotal = countStructureSites(regions)
  if (structureSitesTotal > 0 && templateCustom.structures_found) {
    const rows = describeStructuresFound(templateCustom.structures_found, structureSitesTotal)
    if (rows.length > 0) byKey.set('structures_found', { key: 'structures_found', rows })
  }

  const ordered: MilestoneCategory[] = []
  for (const key of MILESTONE_CATEGORY_ORDER) {
    const category = byKey.get(key)
    if (category) ordered.push(category)
  }
  if (structureFamilies && Object.keys(structureFamilies).length > 0) {
    ordered.push(...describeStructureFamilies(regions, structureFamilies))
  }
  return ordered
}
