import {
  CRATE_VIRTUAL_KEY_PRESETS,
  getVirtualKeyPreset,
  getVirtualKeyPrizeValue,
  isVirtualKeyPrize,
  normalizeVirtualKeyPrizeEntry,
  resolveVirtualKeyId,
} from '@shared/crateKeyPresets'
import type {
  CratePrizeEntry,
  CrateVirtualKeyId,
  EnchantIndexEntry,
  ItemIndexEntry,
  VirtualCrateKeyValues,
} from '../../types'

export const DEFAULT_WEIGHT = 50
export const WEIGHT_STEP = 5
export const DEFAULT_STACK_SIZE = 64
export const LIST_ROW_HEIGHT = 34
export const LIST_OVERSCAN_ROWS = 12

export type PrizeSortColumn = 'value' | 'weight' | 'chance' | 'none'

import { normalizeItemId } from '@shared/itemIds'

export { normalizeItemId }

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function prizeAmountDisplay(amount: string): string {
  return amount.trim() || '1'
}

export function parseAverageAmount(rawAmount: string | undefined): number | undefined {
  if (rawAmount === undefined) return 1
  const s = String(rawAmount).trim()
  if (!s) return 1
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = Number(s)
    return Number.isFinite(n) && n > 0 ? n : undefined
  }
  const m = /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/.exec(s)
  if (!m) return undefined
  const a = Number(m[1])
  const b = Number(m[2])
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return undefined
  return (a + b) / 2
}

/** Copy prize rows for another crate. New entry ids, and override objects that do not alias the source. */
export function cloneCratePrizeEntries(entries: CratePrizeEntry[]): CratePrizeEntry[] {
  const stamp = Date.now()
  return entries.map((row, index) => {
    const normalized = normalizeVirtualKeyPrizeEntry(row)
    const cloned: CratePrizeEntry = {
      ...normalized,
      entryId: `${normalized.itemId}_${stamp}_${index}_${Math.random().toString(36).slice(2, 8)}`,
    }
    if (normalized.override) {
      const enchantments = normalized.override.enchantments
      cloned.override = {
        ...normalized.override,
        ...(enchantments ? { enchantments: { ...enchantments } } : {}),
      }
    }
    return cloned
  })
}

export function getEntryWeight(row: CratePrizeEntry): number {
  const w = row.override?.weight
  return typeof w === 'number' && Number.isFinite(w) ? Math.max(1, Math.round(w)) : DEFAULT_WEIGHT
}

export function formatWeightPercent(weight: number, totalWeight: number): string {
  if (totalWeight <= 0) return '—'
  return `${((weight / totalWeight) * 100).toFixed(1)}%`
}

export function enchantBookCatalogId(enchantId: string, level: number): string {
  return normalizeItemId(`enchanted_book_${enchantId}_${level}`)
}

export function getEnchantBookUnitBuy(
  enchantId: string,
  level: number,
  itemById: Map<string, ItemIndexEntry>
): number | undefined {
  const book = itemById.get(enchantBookCatalogId(enchantId, level))
  if (typeof book?.unitBuy !== 'number' || !Number.isFinite(book.unitBuy)) return undefined
  return book.unitBuy
}

export function sumAppliedEnchantmentValue(
  enchantments: Record<string, number> | undefined,
  itemById: Map<string, ItemIndexEntry>,
  amountMultiplier: number
): number {
  if (!enchantments) return 0
  let sum = 0
  for (const [enchantId, level] of Object.entries(enchantments)) {
    const bookBuy = getEnchantBookUnitBuy(enchantId, level, itemById)
    if (bookBuy !== undefined) sum += bookBuy * amountMultiplier
  }
  return sum
}

export function formatPrizeItemLabel(amount: string, itemName: string, enchantments?: Record<string, number>): string {
  const display = prizeAmountDisplay(amount)
  const hasEnchants = enchantments != null && Object.keys(enchantments).length > 0
  const prefix = hasEnchants ? 'enchanted ' : ''
  if (display === '1') return `${prefix}${itemName}`
  return `${display}x ${prefix}${itemName}`
}

export function formatPrizeListLabel(
  row: CratePrizeEntry,
  amount: string,
  itemById: Map<string, ItemIndexEntry>,
  enchantments?: Record<string, number>
): string {
  if (isVirtualKeyPrize(row)) {
    const keyId = resolveVirtualKeyId(row)
    const preset = keyId ? getVirtualKeyPreset(keyId) : undefined
    const name = preset?.listLabel ?? 'Crate Key'
    const display = prizeAmountDisplay(amount)
    if (display === '1') return name
    return `${display}x ${name}`
  }
  const meta = itemById.get(row.itemId)
  const catalogName = meta?.name ?? row.itemId
  return formatPrizeItemLabel(amount, catalogName, enchantments)
}

export function getPrizeValueNumber(
  row: CratePrizeEntry,
  itemById: Map<string, ItemIndexEntry>,
  virtualKeyValues: VirtualCrateKeyValues
): number | undefined {
  const amount = row.override?.amount !== undefined ? row.override.amount : '1'
  const avgAmount = parseAverageAmount(amount)
  if (avgAmount === undefined) return undefined

  if (isVirtualKeyPrize(row)) {
    return getVirtualKeyPrizeValue(row, virtualKeyValues)
  }

  const meta = itemById.get(row.itemId)
  if (isEnchantedBookCatalogId(row.itemId)) {
    if (typeof meta?.unitBuy !== 'number' || !Number.isFinite(meta.unitBuy)) return undefined
    const value = meta.unitBuy * avgAmount
    return Number.isFinite(value) ? value : undefined
  }

  let total = 0
  let hasComponent = false
  if (typeof meta?.unitBuy === 'number' && Number.isFinite(meta.unitBuy)) {
    total += meta.unitBuy * avgAmount
    hasComponent = true
  }
  const enchantValue = sumAppliedEnchantmentValue(row.override?.enchantments, itemById, avgAmount)
  if (enchantValue > 0) {
    total += enchantValue
    hasComponent = true
  }
  if (!hasComponent) return undefined
  return Number.isFinite(total) ? total : undefined
}

export function formatPrizeValue(
  row: CratePrizeEntry,
  itemById: Map<string, ItemIndexEntry>,
  virtualKeyValues: VirtualCrateKeyValues
): string | null {
  const value = getPrizeValueNumber(row, itemById, virtualKeyValues)
  if (value === undefined) return null
  return formatMoneyAmount(value)
}

export function formatPrizeCategoryLabel(row: CratePrizeEntry, itemById: Map<string, ItemIndexEntry>): string | null {
  if (isVirtualKeyPrize(row)) return 'Keys'
  const cat = itemById.get(row.itemId)?.category?.trim()
  return cat && cat.length > 0 ? cat : null
}

export function formatPrizeCopyValueLabel(
  row: CratePrizeEntry,
  itemById: Map<string, ItemIndexEntry>,
  virtualKeyValues: VirtualCrateKeyValues
): string {
  const value = getPrizeValueNumber(row, itemById, virtualKeyValues)
  if (value !== undefined) return `Value: ${formatMoneyAmount(value)}`
  if (isVirtualKeyPrize(row)) return 'Value: Unknown (No items)'
  return 'Value: Unknown'
}

export function formatPrizeCopyLine(
  row: CratePrizeEntry,
  itemById: Map<string, ItemIndexEntry>,
  virtualKeyValues: VirtualCrateKeyValues,
  totalWeight: number
): string {
  const amount = row.override?.amount !== undefined ? row.override.amount : '1'
  const label = formatPrizeListLabel(row, amount, itemById, row.override?.enchantments)
  const weight = getEntryWeight(row)
  const chance = totalWeight > 0 ? formatWeightPercent(weight, totalWeight) : '0.0%'
  return `${label} - ${formatPrizeCopyValueLabel(row, itemById, virtualKeyValues)} - Weight: ${weight} - Chance: ${chance}`
}

export function buildPrizesCopyListText(
  entries: CratePrizeEntry[],
  itemById: Map<string, ItemIndexEntry>,
  virtualKeyValues: VirtualCrateKeyValues
): string {
  const totalWeight = entries.reduce((sum, row) => sum + getEntryWeight(row), 0)
  return entries
    .map((row) => formatPrizeCopyLine(row, itemById, virtualKeyValues, totalWeight))
    .join('\n')
}

export function formatMoneyAmount(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

export function computePrizePoolStats(
  entries: CratePrizeEntry[],
  itemById: Map<string, ItemIndexEntry>,
  virtualKeyValues: VirtualCrateKeyValues
): {
  totalWeight: number
  totalValue: number | null
  averageValueByWeight: number | null
  missingValueCount: number
} {
  let totalWeight = 0
  let totalValue = 0
  let weightedValueSum = 0
  let valuedWeight = 0
  let missingValueCount = 0
  let hasAnyValue = false

  for (const row of entries) {
    const weight = getEntryWeight(row)
    totalWeight += weight
    const value = getPrizeValueNumber(row, itemById, virtualKeyValues)
    if (value === undefined) {
      missingValueCount += 1
      continue
    }
    hasAnyValue = true
    totalValue += value
    weightedValueSum += value * weight
    valuedWeight += weight
  }

  return {
    totalWeight,
    totalValue: hasAnyValue ? totalValue : null,
    averageValueByWeight: valuedWeight > 0 ? weightedValueSum / valuedWeight : null,
    missingValueCount,
  }
}

export function emptyKeyValuesDraft(): Record<CrateVirtualKeyId, string> {
  return { heart: '', region: '', village: '', nerve: '' }
}

export function keyValuesDraftFromStored(values: VirtualCrateKeyValues): Record<CrateVirtualKeyId, string> {
  const draft = emptyKeyValuesDraft()
  for (const preset of CRATE_VIRTUAL_KEY_PRESETS) {
    const v = values[preset.id]
    if (typeof v === 'number' && Number.isFinite(v)) draft[preset.id] = String(v)
  }
  return draft
}

export function catalogStackSize(item: ItemIndexEntry | undefined): number {
  const raw = item?.stack
  if (raw === undefined) return DEFAULT_STACK_SIZE
  const n = typeof raw === 'number' ? raw : parseInt(String(raw).trim(), 10)
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_STACK_SIZE
}

export function materialIdFromItemId(itemId: string): string {
  return itemId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')
}

export function isEnchantedBookCatalogId(itemId: string): boolean {
  const m = materialIdFromItemId(itemId)
  return m === 'enchanted_book' || m.startsWith('enchanted_book_')
}

export function enchantConflictsWithSet(
  enchantId: string,
  selected: Record<string, number>,
  enchantsById: Map<string, EnchantIndexEntry>
): string | null {
  const def = enchantsById.get(enchantId)
  if (!def) return 'Unknown enchantment'
  for (const otherId of Object.keys(selected)) {
    if (otherId === enchantId) continue
    const other = enchantsById.get(otherId)
    if (!other) continue
    if (def.exclude.includes(otherId)) return `Conflicts with ${other.name}`
    if (other.exclude.includes(enchantId)) return `Conflicts with ${other.name}`
  }
  return null
}

export function formatEnchantTagLabel(
  enchantId: string,
  level: number,
  enchantsById: Map<string, EnchantIndexEntry>
): string {
  const def = enchantsById.get(enchantId)
  const name = (def?.name ?? enchantId.replace(/_/g, ' ')).toUpperCase()
  return `${name} ${level}`
}

export function sortedEnchantmentEntries(
  enchantments: Record<string, number> | undefined
): [string, number][] {
  if (!enchantments) return []
  return Object.entries(enchantments).sort(([a], [b]) => a.localeCompare(b))
}

export function sanitizeOutputStem(raw: string): string {
  const s = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
  return s.length > 0 ? s : 'Crate'
}
