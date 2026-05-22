import { describe, it, expect } from 'vitest'
import { normalizeItemId } from '@shared/itemIds'
import {
  parseAverageAmount,
  inferLevelBand,
  clamp,
  DEFAULT_ITEM_CHANCE,
} from './dropTableEditorUtils'

describe('normalizeItemId', () => {
  it('uppercases and normalizes separators', () => {
    expect(normalizeItemId('  stone-sword  ')).toBe('STONE_SWORD')
  })
})

describe('parseAverageAmount', () => {
  it('defaults empty to 1', () => {
    expect(parseAverageAmount(undefined)).toBe(1)
    expect(parseAverageAmount('')).toBe(1)
  })

  it('parses single number', () => {
    expect(parseAverageAmount('3')).toBe(3)
  })

  it('averages ranges', () => {
    expect(parseAverageAmount('1-3')).toBe(2)
  })
})

describe('inferLevelBand', () => {
  it('matches level bands', () => {
    expect(inferLevelBand(1, 10)).toBe(1)
    expect(inferLevelBand(41, 50)).toBe(5)
    expect(inferLevelBand(5, 15)).toBeNull()
  })
})

describe('clamp', () => {
  it('bounds values', () => {
    expect(clamp(1.5, 0, 1)).toBe(1)
    expect(clamp(-1, 0, 1)).toBe(0)
  })
})

describe('DEFAULT_ITEM_CHANCE', () => {
  it('is 1%', () => {
    expect(DEFAULT_ITEM_CHANCE).toBe(0.01)
  })
})
