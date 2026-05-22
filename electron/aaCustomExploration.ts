import type {
  AAMilestoneCategoryKey,
  AAMilestoneCategorySlots,
  RegionRecord,
} from './types'
import { computeRegionCounts } from './utils/regionStats'
import {
  appendLegendAlertExecute,
  ensureRewardCommandDisplayFromCeCalls,
  indefiniteArticleFor,
  overlayNamedMilestoneReward,
} from './aaMerge'
import {
  countStructureSites,
  generateStructureFamilyCustom,
  generateStructuresFoundCustom,
  warnStructureFamiliesMismatch,
  type StructureFamiliesMap,
} from './aaCustomStructures'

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

const NERVES_TEMPLATE: TierTemplate = {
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

/**
 * Calculate actual tier numbers from a template and total count
 */
export function calculateTiers(
  template: TierTemplate,
  total: number,
  options: TierCalculationOptions = {}
): number[] {
  if (total <= 0) return []

  const half = (options.halfRounding ?? 'floor') === 'ceil'
    ? Math.ceil(total / 2)
    : Math.floor(total / 2)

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

  let filtered = resolvedTiers.filter(t => !t.isFixed || t.value < total)

  filtered = filtered.filter(t => {
    if (!t.isFixed) return true
    if (options.preserveFixedTiers?.includes(t.value)) return true
    if (Math.abs(t.value - half) <= HALF_COLLISION_THRESHOLD) return false
    return true
  })

  const fixedTiers = filtered.filter(t => t.isFixed)
  if (fixedTiers.length > 0) {
    const highestFixed = Math.max(...fixedTiers.map(t => t.value))
    if (total - highestFixed <= ALL_COLLISION_THRESHOLD) {
      const indexToRemove = filtered.findIndex(t => t.isFixed && t.value === highestFixed)
      if (indexToRemove !== -1) {
        filtered.splice(indexToRemove, 1)
      }
    }
  }

  let values = [...new Set(filtered.map(t => t.value))].sort((a, b) => a - b)

  if (half === total && values.includes(half)) {
    values = values.filter(v => v === total || v < half)
  }

  if (total >= 1 && values.includes(0)) {
    values = values.filter(v => v > 0)
  }

  return values
}

function countRegionsByKind(regions: RegionRecord[]): {
  villages: number
  regions: number
  hearts: number
  nerves: number
  netherRegions: number
  netherHearts: number
} {
  const overworldRegions = regions.filter(r => r.world === 'overworld')
  const netherRegions = regions.filter(r => r.world === 'nether')

  return {
    villages: overworldRegions.filter(r => r.kind === 'village').length,
    regions: overworldRegions.filter(r => r.kind === 'region').length,
    hearts: overworldRegions.filter(r => r.kind === 'heart').length,
    nerves: overworldRegions.filter(r => r.kind === 'nerve').length,
    netherRegions: netherRegions.filter(r => r.kind === 'region').length,
    netherHearts: netherRegions.filter(r => r.kind === 'heart').length,
  }
}

function generateCustomCategory(
  templateCategory: Record<string, any>,
  calculatedTiers: number[],
  template: TierTemplate,
  total: number,
  categoryName: string,
  options: TierCalculationOptions = {},
  milestoneSlots?: AAMilestoneCategorySlots
): { [tier: number]: any } {
  const result: { [tier: number]: any } = {}
  const half = (options.halfRounding ?? 'floor') === 'ceil'
    ? Math.ceil(total / 2)
    : Math.floor(total / 2)
  const oddCeilHalf = (options.halfRounding ?? 'floor') === 'ceil' && total % 2 !== 0

  const hasHalfTemplate = '_half' in templateCategory
  const hasAllTemplate = '_all' in templateCategory
  const numericKeys = Object.keys(templateCategory)
    .filter(k => !Number.isNaN(Number(k)))
    .map(Number)
    .sort((a, b) => a - b)
  const allTemplateKey = numericKeys.length > 0 ? numericKeys[numericKeys.length - 1] : null
  const middleIndex = Math.floor(numericKeys.length / 2)
  const fallbackHalfKey = numericKeys[middleIndex] ?? numericKeys[0]

  const firstTierValue = calculatedTiers.length > 0 ? calculatedTiers[0] : null

  for (let i = 0; i < calculatedTiers.length; i++) {
    const tierValue = calculatedTiers[i]
    const isAllTier = tierValue === total && i === calculatedTiers.length - 1
    const isHalfTier = tierValue === half && !isAllTier
    const isFirstTier = tierValue === firstTierValue

    let templateEntry: any
    if (isAllTier && hasAllTemplate) {
      templateEntry = templateCategory['_all']
    } else if (isHalfTier && hasHalfTemplate) {
      templateEntry = templateCategory['_half']
    } else if (isAllTier && allTemplateKey != null) {
      templateEntry = templateCategory[allTemplateKey]
    } else if (isHalfTier) {
      const halfKey = numericKeys.find(k => Math.abs(k - half) <= 5) ?? fallbackHalfKey
      templateEntry = templateCategory[halfKey]
    } else {
      let templateKey = numericKeys.includes(tierValue) ? tierValue : null
      if (templateKey == null) {
        templateKey = numericKeys.reduce((prev, curr) =>
          Math.abs(curr - tierValue) < Math.abs(prev - tierValue) ? curr : prev
        )
      }
      templateEntry = templateCategory[templateKey]
    }
    if (!templateEntry) continue

    const entry = JSON.parse(JSON.stringify(templateEntry))

    entry.Name = `${categoryName}_${tierValue}`

    if (entry.Message) {
      entry.Message = entry.Message.replace(/\d+ villages/g, `${tierValue} villages`)
      entry.Message = entry.Message.replace(/\d+ regions/g, `${tierValue} regions`)
      entry.Message = entry.Message.replace(/\d+ Hearts/g, `${tierValue} Hearts`)
      entry.Message = entry.Message.replace(/\d+ Nerves/g, `${tierValue} Nerves`)

      if (isAllTier && !entry.Message.includes('all')) {
        if (categoryName === 'villages_discovered') {
          entry.Message = 'You discovered all the villages!'
        } else if (categoryName === 'regions_discovered') {
          entry.Message = 'You discovered all the regions!'
        } else if (categoryName === 'hearts_discovered') {
          entry.Message = 'You discovered all the Hearts of regions!'
        } else if (categoryName === 'nerves_discovered') {
          entry.Message = 'You discovered all the Nerves of regions!'
        }
      }

      if (isHalfTier && !entry.Message.includes('half')) {
        if (categoryName === 'villages_discovered') {
          entry.Message = 'You discovered half of all the villages!'
        } else if (categoryName === 'regions_discovered') {
          entry.Message = 'You discovered half of all the regions!'
        } else if (categoryName === 'hearts_discovered') {
          entry.Message = 'You discovered half of all the Hearts of regions!'
        } else if (categoryName === 'nerves_discovered') {
          entry.Message = 'You discovered half of all the Nerves of regions!'
        } else if (categoryName === 'nether_regions_discovered') {
          entry.Message = oddCeilHalf
            ? 'You discovered more than half of all Nether regions!'
            : 'You discovered half of all Nether regions!'
        } else if (categoryName === 'nether_hearts_discovered') {
          entry.Message = oddCeilHalf
            ? 'You discovered more than half of all Nether Hearts!'
            : 'You discovered half of all Nether Hearts!'
        }
      }
    }

    ensureRewardCommandDisplayFromCeCalls(entry)
    if (isAllTier) {
      if (milestoneSlots?.all) overlayNamedMilestoneReward(entry, milestoneSlots, 'all')
      else appendLegendAlertExecute(entry)
    } else if (isHalfTier) {
      if (milestoneSlots?.half) overlayNamedMilestoneReward(entry, milestoneSlots, 'half')
      else appendLegendAlertExecute(entry)
    } else if (isFirstTier) {
      if (milestoneSlots?.first) overlayNamedMilestoneReward(entry, milestoneSlots, 'first')
      else appendLegendAlertExecute(entry)
    } else {
      appendLegendAlertExecute(entry)
    }

    result[tierValue] = entry
  }

  return result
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

/** Custom.total_discovered tiers: percent milestones vs exploration total (TAB / CE denominator). */
export function generateTotalDiscoveredCustom(
  explorationTotal: number,
  serverName: string
): Record<number, any> | null {
  if (explorationTotal <= 0) return null
  if (TOTAL_DISCOVERED_TITLES.length !== TOTAL_DISCOVERED_PERCENTS.length) {
    throw new Error('TOTAL_DISCOVERED_TITLES and TOTAL_DISCOVERED_PERCENTS must match in length')
  }

  const categoryName = 'total_discovered'
  let lastGoal = 0
  const result: Record<number, any> = {}

  for (let i = 0; i < TOTAL_DISCOVERED_PERCENTS.length; i++) {
    const p = TOTAL_DISCOVERED_PERCENTS[i]
    const title = TOTAL_DISCOVERED_TITLES[i]
    let goal = Math.max(1, Math.ceil((explorationTotal * p) / 100))
    if (goal <= lastGoal) goal = lastGoal + 1
    if (goal > explorationTotal) break

    const article = indefiniteArticleFor(title)
    result[goal] = {
      Message: `${p}% of ${serverName} explored!`,
      Name: `${categoryName}_${p}`,
      DisplayName: title,
      Type: p < 50 ? 'normal' : 'rare',
      Reward: {
        Command: {
          Execute: [
            `lp user PLAYER promote explorer`,
            `say §6PLAYER§7 has become ${article} §6${title.toUpperCase()}§7!`,
          ],
        },
      },
    }
    lastGoal = goal
  }

  return Object.keys(result).length > 0 ? result : null
}

/**
 * Generate the owned Custom section categories based on region counts
 */
export function generateAACustom(
  regions: RegionRecord[],
  templateConfig: any,
  structureFamilies?: StructureFamiliesMap,
  serverName: string = '{SERVER_NAME}',
  milestoneRewardOverrides?: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>>
): { [category: string]: { [tier: number]: any } } {
  warnStructureFamiliesMismatch(regions, structureFamilies)

  const counts = countRegionsByKind(regions)
  const explorationTotal = computeRegionCounts(regions).total
  const result: { [category: string]: { [tier: number]: any } } = {}

  const templateCustom = templateConfig.Custom || {}

  if (counts.villages > 0 && templateCustom.villages_discovered) {
    const tiers = calculateTiers(VILLAGES_TEMPLATE, counts.villages)
    if (tiers.length > 0) {
      result.villages_discovered = generateCustomCategory(
        templateCustom.villages_discovered,
        tiers,
        VILLAGES_TEMPLATE,
        counts.villages,
        'villages_discovered',
        {},
        milestoneRewardOverrides?.villages_discovered
      )
    }
  }

  if (counts.regions > 0 && templateCustom.regions_discovered) {
    const tiers = calculateTiers(REGIONS_TEMPLATE, counts.regions)
    if (tiers.length > 0) {
      result.regions_discovered = generateCustomCategory(
        templateCustom.regions_discovered,
        tiers,
        REGIONS_TEMPLATE,
        counts.regions,
        'regions_discovered',
        {},
        milestoneRewardOverrides?.regions_discovered
      )
    }
  }

  if (counts.hearts > 0 && templateCustom.hearts_discovered) {
    const tiers = calculateTiers(HEARTS_TEMPLATE, counts.hearts)
    if (tiers.length > 0) {
      result.hearts_discovered = generateCustomCategory(
        templateCustom.hearts_discovered,
        tiers,
        HEARTS_TEMPLATE,
        counts.hearts,
        'hearts_discovered',
        {},
        milestoneRewardOverrides?.hearts_discovered
      )
    }
  }

  if (counts.nerves > 0 && templateCustom.nerves_discovered) {
    const tiers = calculateTiers(NERVES_TEMPLATE, counts.nerves)
    if (tiers.length > 0) {
      result.nerves_discovered = generateCustomCategory(
        templateCustom.nerves_discovered,
        tiers,
        NERVES_TEMPLATE,
        counts.nerves,
        'nerves_discovered',
        {},
        milestoneRewardOverrides?.nerves_discovered
      )
    }
  }

  if (counts.netherRegions > 0 && templateCustom.nether_regions_discovered) {
    const tiers = calculateTiers(NETHER_REGIONS_TEMPLATE, counts.netherRegions, {
      halfRounding: 'ceil',
      preserveFixedTiers: [1],
    })
    if (tiers.length > 0) {
      result.nether_regions_discovered = generateCustomCategory(
        templateCustom.nether_regions_discovered,
        tiers,
        NETHER_REGIONS_TEMPLATE,
        counts.netherRegions,
        'nether_regions_discovered',
        { halfRounding: 'ceil' },
        milestoneRewardOverrides?.nether_regions_discovered
      )
    }
  }

  if (counts.netherHearts > 0 && templateCustom.nether_hearts_discovered) {
    const tiers = calculateTiers(NETHER_HEARTS_TEMPLATE, counts.netherHearts, {
      halfRounding: 'ceil',
      preserveFixedTiers: [1],
    })
    if (tiers.length > 0) {
      result.nether_hearts_discovered = generateCustomCategory(
        templateCustom.nether_hearts_discovered,
        tiers,
        NETHER_HEARTS_TEMPLATE,
        counts.netherHearts,
        'nether_hearts_discovered',
        { halfRounding: 'ceil' },
        milestoneRewardOverrides?.nether_hearts_discovered
      )
    }
  }

  if (explorationTotal > 0 && templateCustom.total_discovered != null) {
    const td = generateTotalDiscoveredCustom(explorationTotal, serverName)
    if (td) {
      result.total_discovered = td
    }
  }

  const structureSitesTotal = countStructureSites(regions)
  if (structureSitesTotal > 0 && templateCustom.structures_found) {
    const sf = generateStructuresFoundCustom(
      templateCustom.structures_found,
      structureSitesTotal,
      milestoneRewardOverrides?.structures_found
    )
    if (sf) {
      result.structures_found = sf
    }
  }

  if (structureFamilies && Object.keys(structureFamilies).length > 0) {
    Object.assign(result, generateStructureFamilyCustom(regions, structureFamilies))
  }

  return result
}
