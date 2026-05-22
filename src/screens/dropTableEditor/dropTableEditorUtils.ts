export function normalizeItemId(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_').toUpperCase()
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export const DEFAULT_ITEM_CHANCE = 0.01
export const CHANCE_STEP = 0.001

export const LIST_ROW_HEIGHT = 34
export const LIST_OVERSCAN_ROWS = 12

export const LEVEL_BANDS: Array<{ level: 1 | 2 | 3 | 4 | 5; min: number; max: number }> = [
  { level: 1, min: 1, max: 10 },
  { level: 2, min: 11, max: 20 },
  { level: 3, min: 21, max: 30 },
  { level: 4, min: 31, max: 40 },
  { level: 5, min: 41, max: 50 },
]

export function parseAverageAmount(rawAmount: string | undefined): number | undefined {
  if (!rawAmount) return 1
  const s = rawAmount.trim()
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

export function inferLevelBand(minLevel?: number, maxLevel?: number): 1 | 2 | 3 | 4 | 5 | null {
  for (const band of LEVEL_BANDS) {
    if (minLevel === band.min && maxLevel === band.max) return band.level
  }
  return null
}

export type ItemListSortColumn = 'name' | 'category' | 'unitBuy'
export type SelectedSortColumn = 'itemId' | 'unitBuy' | 'chance' | 'avgValue'
