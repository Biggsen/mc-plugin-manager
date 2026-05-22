import { describe, it, expect } from 'vitest'
import { normalizeItemId } from '@shared/itemIds'
import {
  getEntryWeight,
  formatWeightPercent,
  computePrizePoolStats,
  sanitizeOutputStem,
  parseAverageAmount,
} from './crateEditorUtils'
import type { CratePrizeEntry, ItemIndexEntry } from '../../types'

describe('getEntryWeight', () => {
  it('defaults to 50 when override missing', () => {
    expect(getEntryWeight({ entryId: 'a', itemId: 'STONE' })).toBe(50)
  })

  it('uses override weight when set', () => {
    expect(getEntryWeight({ entryId: 'a', itemId: 'STONE', override: { weight: 120 } })).toBe(120)
  })
})

describe('formatWeightPercent', () => {
  it('formats share of total', () => {
    expect(formatWeightPercent(25, 100)).toBe('25.0%')
  })

  it('returns em dash when total is zero', () => {
    expect(formatWeightPercent(10, 0)).toBe('—')
  })
})

describe('sanitizeOutputStem', () => {
  it('normalizes crate filename stem', () => {
    expect(sanitizeOutputStem('  My Crate!  ')).toBe('My_Crate')
  })

  it('falls back to Crate when empty', () => {
    expect(sanitizeOutputStem('   ')).toBe('Crate')
  })
})

describe('parseAverageAmount', () => {
  it('defaults undefined to 1', () => {
    expect(parseAverageAmount(undefined)).toBe(1)
  })
})

describe('computePrizePoolStats', () => {
  it('sums weights and values from catalog prices', () => {
    const itemById = new Map<string, ItemIndexEntry>([
      ['STONE', { id: 'STONE', name: 'Stone', rawKey: 'stone', unitBuy: 10 }],
    ])
    const entries: CratePrizeEntry[] = [
      { entryId: '1', itemId: 'STONE', override: { weight: 50 } },
      { entryId: '2', itemId: 'STONE', override: { weight: 50, amount: '2' } },
    ]
    const stats = computePrizePoolStats(entries, itemById, {})
    expect(stats.totalWeight).toBe(100)
    expect(stats.totalValue).toBe(30)
    expect(stats.averageValueByWeight).toBe(15)
    expect(stats.missingValueCount).toBe(0)
  })
})

describe('normalizeItemId', () => {
  it('uppercases ids', () => {
    expect(normalizeItemId('diamond')).toBe('DIAMOND')
  })
})
