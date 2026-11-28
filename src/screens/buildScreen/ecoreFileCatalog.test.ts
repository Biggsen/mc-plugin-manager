import { describe, expect, it } from 'vitest'
import { ecoreFileVersionLabel } from './ecoreFileCatalog'

describe('ecoreFileVersionLabel', () => {
  it('shows Never for activation sites until that file has its own serial', () => {
    expect(ecoreFileVersionLabel('activation-sites', undefined, 4)).toBe('Never')
    expect(ecoreFileVersionLabel('activation-sites', 1, 4)).toBe('v1')
    expect(ecoreFileVersionLabel('activation-sites', 2, 4)).toBe('v2')
  })

  it('keeps the shared serial for files that existed before the split', () => {
    expect(ecoreFileVersionLabel('detection-sites', undefined, 4)).toBe('v4')
    expect(ecoreFileVersionLabel('detection-sites', 6, 4)).toBe('v6')
  })
})
