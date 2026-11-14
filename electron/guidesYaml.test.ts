import { describe, expect, it } from 'vitest'
import { renderGuidesYaml } from './guidesYaml'

const CHAPTER_TITLES = [
  'Welcome',
  'Discovery',
  'Lore',
  'Regions & Mobs',
  'Structures',
  'Death & Inventory',
  'Navigation',
  'Crates & Keys',
  'Protection',
]

describe('renderGuidesYaml', () => {
  it('keeps the server-name token and the nine chapters', () => {
    const text = renderGuidesYaml()
    expect(text).toContain('{SERVER_NAME}')
    expect(text).not.toMatch(/Charidh|Lowothra/)
    for (const title of CHAPTER_TITLES) {
      expect(text).toContain(`title: "${title}"`)
    }
    expect(text.match(/title: "/g)).toHaveLength(CHAPTER_TITLES.length)
  })
})
