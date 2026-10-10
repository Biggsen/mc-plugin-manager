import { describe, expect, it } from 'vitest'
import { guideBooksToWrite } from './guideBookSelection'

const available = ['guide_intro.yml', 'guide_lore.yml', 'guide_structures.yml']

describe('guideBooksToWrite', () => {
  it('writes every book when no selection is passed', () => {
    expect(guideBooksToWrite(available, undefined, true)).toEqual([
      'guide_intro.yml',
      'guide_lore.yml',
      'guide_structures.yml',
    ])
  })

  it('omits the lore guide when the profile has no lore', () => {
    expect(guideBooksToWrite(available, undefined, false)).toEqual([
      'guide_intro.yml',
      'guide_structures.yml',
    ])
  })

  it('writes only the requested books', () => {
    expect(guideBooksToWrite(available, ['guide_structures.yml'], true)).toEqual([
      'guide_structures.yml',
    ])
  })

  it('still drops lore when it was requested but the profile has none', () => {
    expect(
      guideBooksToWrite(available, ['guide_lore.yml', 'guide_structures.yml'], false)
    ).toEqual(['guide_structures.yml'])
  })
})
