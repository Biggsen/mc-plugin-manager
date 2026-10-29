const yaml = require('yaml')

import type { AAMilestoneCategorySlots, RegionRecord } from './types'
import { liftClaimblocks } from './shared/claimblocksReward'
import { claimblocksFromAcbLine } from './shared/claimblocksReward'
import { extractCeCallToken } from './shared/ceRewardTokens'
import { ceRewardCatalogLookup } from './shared/ceRewardValue'
import {
  assembleMilestoneCategories,
  type MilestoneCategory,
  type MilestoneRewardParts,
  type MilestoneRow,
  type StructureFamiliesMap,
} from './shared/milestoneTiers'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

const BOOK_PREFIX = 'enchanted_book_'
const POTION_PREFIXES: Array<{ prefix: string; material: string }> = [
  { prefix: 'lingering_potion_of_', material: 'lingering_potion' },
  { prefix: 'splash_potion_of_', material: 'splash_potion' },
  { prefix: 'potion_of_', material: 'potion' },
]

const EFFECT_RENAMES: Record<string, string> = {
  the_turtle_master: 'turtle_master',
  wind_charging: 'wind_charged',
  infestation: 'infested',
}

const UNTYPED_POTION_IDS = new Set(['awkward_potion', 'mundane_potion', 'thick_potion'])

const PROMOTE_LINE = /^lp\s+user\s+PLAYER\s+promote\s+explorer\s*$/i

export interface MilestonesRenderResult {
  yaml: string
  /** CE book/potion commands whose catalog id is absent from the item list. Informational. */
  missingCeRewards: string[]
  /** Unrecognised special item ids and other execute lines left out of the file. */
  warnings: string[]
}

interface ItemNotice {
  warnings: string[]
}

type YamlItem =
  | string
  | {
      material: string
      amount: number
      enchantments?: Record<string, number>
      'potion-type'?: string
    }

function itemLines(items: string | string[] | undefined): string[] {
  if (!items) return []
  return typeof items === 'string' ? [items] : items
}

function splitItemLine(line: string): { rawId: string; id: string; amount: number } | null {
  const trimmed = line.trim()
  if (!trimmed) return null
  const match = /^(.+?)\s+(\d+(?:\.\d+)?)\s*$/.exec(trimmed)
  if (!match) return { rawId: trimmed, id: trimmed.toLowerCase(), amount: 1 }
  const amount = Math.round(Number(match[2]))
  if (!Number.isFinite(amount) || amount < 1) return null
  return { rawId: match[1].trim(), id: match[1].trim().toLowerCase(), amount }
}

function isSpecialItemId(id: string): boolean {
  if (id === 'enchanted_book' || id.startsWith(BOOK_PREFIX)) return true
  if (UNTYPED_POTION_IDS.has(id)) return true
  return POTION_PREFIXES.some((entry) => id.startsWith(entry.prefix))
}

function potionTypeName(effect: string, variant: 'normal' | 'long' | 'strong'): string {
  const name = EFFECT_RENAMES[effect] ?? effect
  if (variant === 'long') return `long_${name}`
  if (variant === 'strong') return `strong_${name}`
  return name
}

function splitPotionRest(rest: string): { effect: string; variant: 'normal' | 'long' | 'strong' } | null {
  if (!rest || rest.endsWith('_')) return null
  if (rest.endsWith('_extended')) {
    const effect = rest.slice(0, -'_extended'.length)
    return effect ? { effect, variant: 'long' } : null
  }
  if (rest.endsWith('_2')) {
    const effect = rest.slice(0, -2)
    return effect ? { effect, variant: 'strong' } : null
  }
  if (rest.endsWith('_1')) {
    const effect = rest.slice(0, -2)
    return effect ? { effect, variant: 'normal' } : null
  }
  if (/_\d+$/.test(rest)) return null
  return { effect: rest, variant: 'normal' }
}

function expandSpecialItem(
  id: string,
  amount: number
): { item: YamlItem } | { warning: string } | null {
  if (!isSpecialItemId(id)) return null
  if (UNTYPED_POTION_IDS.has(id) || id === 'enchanted_book') {
    return { warning: id }
  }
  if (id.startsWith(BOOK_PREFIX)) {
    const match = /^enchanted_book_(.+)_(\d+)$/.exec(id)
    const level = match ? Number(match[2]) : NaN
    if (!match?.[1] || !Number.isInteger(level) || level < 1) return { warning: id }
    return {
      item: {
        material: 'enchanted_book',
        amount,
        enchantments: { [match[1]]: level },
      },
    }
  }
  for (const prefix of POTION_PREFIXES) {
    if (!id.startsWith(prefix.prefix)) continue
    const split = splitPotionRest(id.slice(prefix.prefix.length))
    if (!split) return { warning: id }
    return {
      item: {
        material: prefix.material,
        amount,
        'potion-type': potionTypeName(split.effect, split.variant),
      },
    }
  }
  return { warning: id }
}

export function expandMilestoneItems(
  items: string | string[] | undefined,
  milestoneId: string
): { items: YamlItem[]; warnings: string[] } {
  const warnings: string[] = []
  const expanded: YamlItem[] = []
  for (const line of itemLines(items)) {
    const parsed = splitItemLine(line)
    if (!parsed) {
      warnings.push(`Milestones: omitted unrecognised item "${line.trim()}" on ${milestoneId}`)
      continue
    }
    const special = expandSpecialItem(parsed.id, parsed.amount)
    if (!special) {
      expanded.push(`${parsed.rawId} ${parsed.amount}`)
      continue
    }
    if ('warning' in special) {
      warnings.push(`Milestones: omitted unrecognised item "${parsed.id}" on ${milestoneId}`)
      continue
    }
    expanded.push(special.item)
  }
  return { items: expanded, warnings }
}

function quantityOfCatalogId(items: string | string[] | undefined, catalogId: string): number {
  const want = catalogId.toLowerCase()
  let sum = 0
  for (const line of itemLines(items)) {
    const parsed = splitItemLine(line)
    if (parsed && parsed.id === want) sum += parsed.amount
  }
  return sum
}

function missingCeLines(row: MilestoneRow, reward: MilestoneRewardParts): string[] {
  const notes: string[] = []
  for (const line of reward.execute) {
    const token = extractCeCallToken(line)
    if (!token || (!token.startsWith('get_book_') && !token.startsWith('get_potion_'))) continue
    const lookup = ceRewardCatalogLookup(token)
    const covered =
      lookup != null && quantityOfCatalogId(reward.items, lookup.catalogId) >= lookup.quantity
    if (!covered) {
      notes.push(`Milestones: ${row.id} is missing an item for ${token}`)
    }
  }
  return notes
}

function consumeExecute(
  row: MilestoneRow,
  reward: MilestoneRewardParts
): { broadcast?: string; promotionCommand?: string; claimblocks?: number; warnings: string[] } {
  let broadcast = row.broadcast
  let promotionCommand = row.promotionCommand
  let claimblocks = reward.claimblocks
  const warnings: string[] = []
  for (const line of reward.execute) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const acb = claimblocksFromAcbLine(trimmed)
    if (acb != null) {
      if (claimblocks == null) claimblocks = acb
      continue
    }
    const token = extractCeCallToken(trimmed)
    if (token && (token.startsWith('get_book_') || token.startsWith('get_potion_'))) continue
    if (/^say\s+/i.test(trimmed)) {
      if (!broadcast) {
        broadcast = trimmed.replace(/^say\s+/i, '').replace(/PLAYER/g, '{player}')
      }
      continue
    }
    if (PROMOTE_LINE.test(trimmed)) {
      if (!promotionCommand) promotionCommand = trimmed.replace(/PLAYER/g, '{player}')
      continue
    }
    warnings.push(`Milestones: unsupported command on ${row.id}: ${trimmed}`)
  }
  return { broadcast, promotionCommand, claimblocks, warnings }
}

function resolveReward(
  row: MilestoneRow,
  slots: AAMilestoneCategorySlots | undefined
): MilestoneRewardParts {
  const slot = row.librarySlot && slots ? slots[row.librarySlot] : undefined
  if (!slot) return row.fallbackReward
  const lifted = liftClaimblocks(slot)
  return {
    experience: lifted.experience,
    claimblocks: lifted.claimblocks,
    items: lifted.items,
    execute: lifted.command?.execute ?? [],
  }
}

function milestoneNode(
  row: MilestoneRow,
  slots: AAMilestoneCategorySlots | undefined,
  notices: ItemNotice,
  missingCeRewards: string[]
): Record<string, unknown> {
  const reward = resolveReward(row, slots)
  missingCeRewards.push(...missingCeLines(row, reward))
  const expanded = expandMilestoneItems(reward.items, row.id)
  notices.warnings.push(...expanded.warnings)
  const consumed = consumeExecute(row, reward)
  notices.warnings.push(...consumed.warnings)

  const node: Record<string, unknown> = {
    id: row.id,
    threshold: row.threshold,
  }
  if (row.displayName) node['display-name'] = row.displayName
  if (row.message) node.message = row.message
  const rewards: Record<string, unknown> = {}
  if (typeof reward.experience === 'number') rewards.xp = reward.experience
  if (typeof consumed.claimblocks === 'number' && consumed.claimblocks > 0) {
    rewards.claimblocks = consumed.claimblocks
  }
  if (expanded.items.length > 0) rewards.items = expanded.items
  if (Object.keys(rewards).length > 0) node.rewards = rewards
  if (consumed.promotionCommand) {
    node.promotion = { command: consumed.promotionCommand }
  }
  if (consumed.broadcast) node.broadcast = consumed.broadcast
  return node
}

export function renderExplorationMilestonesYaml(
  categories: MilestoneCategory[],
  serverName: string,
  slotsByCategory?: Partial<Record<string, AAMilestoneCategorySlots>>
): MilestonesRenderResult {
  const notices: ItemNotice = { warnings: [] }
  const missingCeRewards: string[] = []
  const milestones: Record<string, unknown[]> = {}
  for (const category of categories) {
    if (category.rows.length === 0) continue
    const slots = slotsByCategory?.[category.key]
    milestones[category.key] = category.rows.map((row) =>
      milestoneNode(row, slots, notices, missingCeRewards)
    )
  }

  const name = serverName.replace(/[\r\n]/g, ' ').trim() || 'Server'
  const body = yaml.stringify({ milestones }, YAML_STRINGIFY_OPTIONS)
  const yamlText = `# ${name} milestones. A player already past a threshold is not paid again.
# Claim blocks use rewards.claimblocks-command from config.yml.
${body.endsWith('\n') ? body : `${body}\n`}`
  return { yaml: yamlText, missingCeRewards, warnings: notices.warnings }
}

export function renderMilestonesDocument(args: {
  regions: RegionRecord[]
  templateConfig: any
  structureFamilies?: StructureFamiliesMap
  serverName: string
  slotsByCategory?: Partial<Record<string, AAMilestoneCategorySlots>>
}): MilestonesRenderResult {
  const categories = assembleMilestoneCategories(
    args.regions,
    args.templateConfig,
    args.structureFamilies,
    args.serverName
  )
  return renderExplorationMilestonesYaml(categories, args.serverName, args.slotsByCategory)
}
