import type {
  AAMilestoneCategoryKey,
  AAMilestoneCategorySlots,
  RegionRecord,
} from './types'
import {
  appendLegendAlertExecute,
  ensureRewardCommandDisplayFromCeCalls,
  overlayNamedMilestoneReward,
} from './aaMerge'
import {
  mapStructureFamiliesToCustom,
  mapStructuresFoundToCustom,
  warnStructureFamiliesMismatch,
  type StructureFamiliesMap,
} from './aaCustomStructures'
import {
  assembleMilestoneCategories,
  describeTotalDiscovered,
  type MilestoneCategory,
  type MilestoneRow,
} from './shared/milestoneTiers'

export {
  calculateTiers,
  HEARTS_TEMPLATE,
  NETHER_HEARTS_TEMPLATE,
  NETHER_REGIONS_TEMPLATE,
  REGIONS_TEMPLATE,
  VILLAGES_TEMPLATE,
} from './shared/milestoneTiers'
export type { TierCalculationOptions, TierTemplate } from './shared/milestoneTiers'

function aaPlayerText(text: string): string {
  return text.replace(/\{player\}/g, 'PLAYER')
}

export function mapExplorationRowsToCustom(
  rows: MilestoneRow[],
  milestoneSlots?: AAMilestoneCategorySlots
): { [tier: number]: any } {
  const result: { [tier: number]: any } = {}
  for (const row of rows) {
    if (!row.templateEntry) continue
    const entry = JSON.parse(JSON.stringify(row.templateEntry))
    entry.Name = row.id
    if (row.message) entry.Message = row.message

    ensureRewardCommandDisplayFromCeCalls(entry)
    if (row.librarySlot && milestoneSlots?.[row.librarySlot]) {
      overlayNamedMilestoneReward(entry, milestoneSlots, row.librarySlot)
    } else {
      appendLegendAlertExecute(entry)
    }
    result[row.threshold] = entry
  }
  return result
}

function mapTotalRows(rows: MilestoneRow[]): Record<number, any> {
  const result: Record<number, any> = {}
  for (const row of rows) {
    const execute = [
      row.promotionCommand ? aaPlayerText(row.promotionCommand) : 'lp user PLAYER promote explorer',
    ]
    if (row.broadcast) execute.push(`say ${aaPlayerText(row.broadcast)}`)
    result[row.threshold] = {
      Message: row.message,
      Name: row.id,
      DisplayName: row.displayName,
      Type: row.aaType,
      Reward: { Command: { Execute: execute } },
    }
  }
  return result
}

/** Custom.total_discovered tiers: percent milestones vs exploration total (TAB / CE denominator). */
export function generateTotalDiscoveredCustom(
  explorationTotal: number,
  serverName: string
): Record<number, any> | null {
  const rows = describeTotalDiscovered(explorationTotal, serverName)
  if (rows.length === 0) return null
  return mapTotalRows(rows)
}

function mapCategory(
  category: MilestoneCategory,
  milestoneRewardOverrides?: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>>
): { [tier: number]: any } | null {
  const slots =
    category.key in (milestoneRewardOverrides ?? {})
      ? milestoneRewardOverrides?.[category.key as AAMilestoneCategoryKey]
      : undefined
  if (category.rows[0]?.kind === 'exploration') {
    return mapExplorationRowsToCustom(category.rows, slots)
  }
  if (category.rows[0]?.kind === 'structuresFound') {
    return mapStructuresFoundToCustom(category.rows, slots)
  }
  if (category.rows[0]?.kind === 'total') {
    return mapTotalRows(category.rows)
  }
  if (category.rows[0]?.kind === 'family') {
    return mapStructureFamiliesToCustom(category.rows)
  }
  return null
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

  const categories = assembleMilestoneCategories(
    regions,
    templateConfig,
    structureFamilies,
    serverName
  )
  const result: { [category: string]: { [tier: number]: any } } = {}
  for (const category of categories) {
    const mapped = mapCategory(category, milestoneRewardOverrides)
    if (mapped && Object.keys(mapped).length > 0) {
      result[category.key] = mapped
    }
  }
  return result
}
