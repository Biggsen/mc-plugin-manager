import { describe, expect, it } from 'vitest'
import { currentGuideBookVersion, nextGuideBookVersion } from './guideBookVersions'

describe('guide book versions', () => {
  it('falls back to the shared BookGUI serial until a book has its own', () => {
    expect(currentGuideBookVersion(undefined, 3)).toBe(3)
    expect(nextGuideBookVersion(undefined, 3, false)).toBe(4)
  })

  it('uses a book serial on its own once one is stored', () => {
    expect(currentGuideBookVersion(5, 3)).toBe(5)
    expect(nextGuideBookVersion(5, 3, false)).toBe(6)
  })

  it('does not bump during a test build', () => {
    expect(nextGuideBookVersion(5, 3, true)).toBe(5)
    expect(nextGuideBookVersion(undefined, undefined, true)).toBe(1)
  })
})
