import { describe, it, expect } from 'vitest'
import { normalizeItemId } from './itemIds'

describe('normalizeItemId', () => {
  it('uppercases and normalizes separators', () => {
    expect(normalizeItemId('  stone-sword  ')).toBe('STONE_SWORD')
    expect(normalizeItemId('iron_ingot')).toBe('IRON_INGOT')
  })

  it('collapses repeated underscores', () => {
    expect(normalizeItemId('foo__bar')).toBe('FOO_BAR')
  })
})
