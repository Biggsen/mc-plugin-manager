import type { AAMilestoneCategorySlots, RegionRecord } from './types'
import {
  appendLegendAlertExecute,
  applyMilestoneRewardToEntry,
  ensureRewardCommandDisplayFromCeCalls,
} from './aaMerge'
import type { MilestoneRewardParts, MilestoneRow, StructureFamiliesMap } from './shared/milestoneTiers'
import {
  countStructureSites,
  describeStructureFamilies,
  describeStructuresFound,
  structureTypeToSingularTitle,
  structuresFoundTenDisplayNames,
  structuresFoundTierSpecs,
} from './shared/milestoneTiers'

export {
  countStructureSites,
  structureTypeToSingularTitle,
  structuresFoundTenDisplayNames,
  structuresFoundTierSpecs,
}
export type { StructureFamiliesMap }

function claimReward(claim: number): Record<string, unknown> {
  return {
    Command: {
      Execute: [`acb PLAYER +${claim}`],
      Display: `${claim} claimblocks`,
    },
  }
}

function claimAmount(reward: MilestoneRewardParts, fallback: number): number {
  return typeof reward.claimblocks === 'number' ? reward.claimblocks : fallback
}

export function mapStructuresFoundToCustom(
  rows: MilestoneRow[],
  milestoneSlots?: AAMilestoneCategorySlots
): { [tier: number]: any } {
  const result: { [tier: number]: any } = {}
  for (const row of rows) {
    if (!row.templateEntry) continue
    const entry = JSON.parse(JSON.stringify(row.templateEntry))
    entry.Name = row.id

    if (row.role === 'ten') {
      entry.Reward = claimReward(claimAmount(row.fallbackReward, 100))
    } else {
      const librarySlot = row.librarySlot
      if (librarySlot && milestoneSlots?.[librarySlot]) {
        applyMilestoneRewardToEntry(entry, milestoneSlots[librarySlot])
      } else {
        const claim = row.role === 'all' ? 500 : 200
        entry.Reward = claimReward(claimAmount(row.fallbackReward, claim))
        ensureRewardCommandDisplayFromCeCalls(entry)
        appendLegendAlertExecute(entry)
      }
    }

    entry.Message = row.message
    entry.DisplayName = row.displayName
    entry.Type = row.aaType

    if (row.role === 'ten') {
      ensureRewardCommandDisplayFromCeCalls(entry)
      appendLegendAlertExecute(entry)
    }
    result[row.threshold] = entry
  }
  return result
}

export function generateStructuresFoundCustom(
  templateCategory: Record<string, any>,
  total: number,
  milestoneSlots?: AAMilestoneCategorySlots
): { [tier: number]: any } | null {
  const rows = describeStructuresFound(templateCategory, total)
  if (rows.length === 0) return null
  const result = mapStructuresFoundToCustom(rows, milestoneSlots)
  return Object.keys(result).length > 0 ? result : null
}

export function mapStructureFamiliesToCustom(rows: MilestoneRow[]): { [tier: number]: any } {
  const result: { [tier: number]: any } = {}
  for (const row of rows) {
    const claim = row.fallbackReward.claimblocks ?? 0
    const structureEntry: Record<string, unknown> = {
      Message: row.message,
      Name: row.id,
      DisplayName: row.displayName,
      Type: row.aaType ?? 'normal',
      Reward: {
        Experience: row.fallbackReward.experience,
        Command: {
          Execute: [`acb PLAYER +${claim}`],
          Display: `${claim} claimblocks`,
        },
      },
    }
    appendLegendAlertExecute(structureEntry)
    result[row.threshold] = structureEntry
  }
  return result
}

export function generateStructureFamilyCustom(
  regions: RegionRecord[],
  structureFamilies: StructureFamiliesMap
): { [category: string]: { [tier: number]: any } } {
  const result: { [category: string]: { [tier: number]: any } } = {}
  for (const category of describeStructureFamilies(regions, structureFamilies)) {
    result[category.key] = mapStructureFamiliesToCustom(category.rows)
  }
  return result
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
