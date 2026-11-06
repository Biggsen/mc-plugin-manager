import { describe, expect, it } from 'vitest'
import { commandSnapshot } from './MilestoneRewardCommandsEditor'

describe('commandSnapshot', () => {
  it('treats undefined command as empty execute', () => {
    expect(commandSnapshot(undefined)).toBe(JSON.stringify({ execute: [], display: '' }))
  })

  it('includes execute and display for comparison', () => {
    const cmd = {
      execute: ['lp user PLAYER promote explorer'],
      display: 'Explorer',
    }
    expect(commandSnapshot(cmd)).toBe(JSON.stringify(cmd))
  })

  it('differs when execute lines change', () => {
    const a = commandSnapshot({
      execute: ['lp user PLAYER promote explorer'],
    })
    const b = commandSnapshot({
      execute: ['lp user PLAYER promote explorer', 'say hello PLAYER'],
    })
    expect(a).not.toBe(b)
  })
})
