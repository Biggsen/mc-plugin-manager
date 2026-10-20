import { describe, expect, it } from 'vitest'
import { displayWithClaimblocks, liftClaimblocks, milestoneRewardIsEmpty } from './claimblocksReward'

describe('liftClaimblocks', () => {
  it('moves an acb line onto the claimblocks number and drops its display fragment', () => {
    expect(
      liftClaimblocks({
        command: {
          execute: ['acb PLAYER +200'],
          display: '200 claimblocks',
        },
      })
    ).toEqual({ claimblocks: 200 })
  })

  it('keeps other commands and strips only the claimblocks display fragment', () => {
    expect(
      liftClaimblocks({
        command: {
          execute: [
            'ce call get_book_mending player:PLAYER',
            'acb PLAYER +1000',
            'say §6PLAYER§7 has become a §6STRUCTURE LEGEND§7!',
          ],
          display: 'Mending and 1000 claimblocks',
        },
      })
    ).toEqual({
      claimblocks: 1000,
      command: {
        execute: [
          'ce call get_book_mending player:PLAYER',
          'say §6PLAYER§7 has become a §6STRUCTURE LEGEND§7!',
        ],
        display: 'Mending',
      },
    })
  })

  it('keeps an explicit claimblocks number when an acb line disagrees', () => {
    expect(
      liftClaimblocks({
        claimblocks: 1000,
        command: { execute: ['acb PLAYER +200'] },
      })
    ).toEqual({ claimblocks: 1000 })
  })

  it('sums several acb lines when the number is unset', () => {
    expect(
      liftClaimblocks({
        command: { execute: ['acb PLAYER +200', 'acb PLAYER +50'] },
      })
    ).toEqual({ claimblocks: 250 })
  })
})

describe('displayWithClaimblocks', () => {
  it('appends the claimblocks label after an existing display', () => {
    expect(displayWithClaimblocks('Mending', 1000)).toBe('Mending and 1000 claimblocks')
    expect(displayWithClaimblocks('200 claimblocks', 1000)).toBe('1000 claimblocks')
    expect(displayWithClaimblocks(undefined, 500)).toBe('500 claimblocks')
  })
})

describe('milestoneRewardIsEmpty', () => {
  it('treats a claimblocks-only reward as present', () => {
    expect(milestoneRewardIsEmpty(undefined)).toBe(true)
    expect(milestoneRewardIsEmpty({})).toBe(true)
    expect(milestoneRewardIsEmpty({ claimblocks: 1000 })).toBe(false)
  })
})
