import { describe, expect, it } from 'vitest'
import { parseChangelog } from './changelog'

describe('parseChangelog', () => {
  it('keeps dated notes and shows the newest date first', () => {
    const entries = parseChangelog(`
Ignore this intro.

## 2026-06-02

- Older note.

## 2026-11-03

- Newer note.
- Second line.
`)

    expect(entries).toEqual([
      { date: '2026-11-03', notes: ['Newer note.', 'Second line.'] },
      { date: '2026-06-02', notes: ['Older note.'] },
    ])
  })

  it('drops a heading that has no notes', () => {
    expect(parseChangelog('## 2026-11-03\n\n## 2026-06-02\n\n- Kept.')).toEqual([
      { date: '2026-06-02', notes: ['Kept.'] },
    ])
  })
})
