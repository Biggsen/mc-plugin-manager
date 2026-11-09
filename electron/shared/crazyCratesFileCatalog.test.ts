import { describe, expect, it } from 'vitest'
import {
  CRAZYCRATES_CONFIG_FILE_ID,
  crazyCratesCrateFileId,
  crazyCratesFileLabel,
  listCrazyCratesFileRows,
} from './crazyCratesFileCatalog'

describe('CrazyCrates file rows', () => {
  it('uses the bundled crates when a server has no assignment', () => {
    expect(listCrazyCratesFileRows([], [])).toEqual([
      { id: CRAZYCRATES_CONFIG_FILE_ID, label: 'Config' },
      { id: crazyCratesCrateFileId('HeartCrate'), label: 'Heart crate' },
      { id: crazyCratesCrateFileId('RegionCrate'), label: 'Region crate' },
      { id: crazyCratesCrateFileId('VillageCrate'), label: 'Village crate' },
    ])
  })

  it('lists assigned crates and skips missing or duplicate stems', () => {
    const rows = listCrazyCratesFileRows(
      ['missing', 'heart', 'blank', 'heart-again', 'nerve'],
      [
        { id: 'heart', name: 'Heart', outputStem: 'HeartCrate' },
        { id: 'blank', name: 'Blank', outputStem: '  ' },
        { id: 'heart-again', name: 'Heart again', outputStem: 'heartcrate' },
        { id: 'nerve', name: '  ', outputStem: 'NerveCrate' },
      ]
    )
    expect(rows).toEqual([
      { id: 'config', label: 'Config' },
      { id: 'crate:HeartCrate', label: 'Heart' },
      { id: 'crate:NerveCrate', label: 'NerveCrate' },
    ])
  })

  it('labels a snapshot id when the library row is gone', () => {
    expect(crazyCratesFileLabel('config')).toBe('Config')
    expect(crazyCratesFileLabel('crate:HeartCrate')).toBe('Heart crate')
    expect(crazyCratesFileLabel('crate:CustomCrate')).toBe('CustomCrate')
  })
})
