import type { AAMilestoneReward } from './types'

const ACB_LINE = /^acb\s+PLAYER\s+\+(\d+)\s*$/i
const CLAIMBLOCKS_DISPLAY_PART = /^\d+\s+claimblocks$/i

export function claimblocksFromAcbLine(line: string): number | null {
  const match = String(line).trim().match(ACB_LINE)
  if (!match) return null
  const amount = Number(match[1])
  if (!Number.isInteger(amount) || amount < 0) return null
  return amount
}

export function milestoneRewardIsEmpty(reward: AAMilestoneReward | undefined): boolean {
  if (!reward) return true
  return (
    reward.experience === undefined &&
    reward.claimblocks === undefined &&
    reward.items === undefined &&
    !reward.command?.execute?.length
  )
}

function displayWithoutClaimblocks(display: string | undefined): string {
  return (display ?? '')
    .split(/\s+and\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !CLAIMBLOCKS_DISPLAY_PART.test(part))
    .join(' and ')
}

/** Move `acb PLAYER +N` lines onto `claimblocks` so the build owns that command. */
export function liftClaimblocks(reward: AAMilestoneReward): AAMilestoneReward {
  const amounts: number[] = []
  const rest: string[] = []
  for (const line of reward.command?.execute ?? []) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const amount = claimblocksFromAcbLine(trimmed)
    if (amount != null) amounts.push(amount)
    else rest.push(trimmed)
  }

  let claimblocks = reward.claimblocks
  if (claimblocks === undefined && amounts.length > 0) {
    claimblocks = amounts.reduce((sum, amount) => sum + amount, 0)
  }

  const display = displayWithoutClaimblocks(reward.command?.display)
  const next: AAMilestoneReward = {}
  if (reward.experience !== undefined) next.experience = reward.experience
  if (reward.items !== undefined) next.items = reward.items
  if (typeof claimblocks === 'number' && Number.isFinite(claimblocks)) next.claimblocks = claimblocks
  if (rest.length > 0) {
    next.command = display ? { execute: rest, display } : { execute: rest }
  }
  return next
}

export function displayWithClaimblocks(existing: string | undefined, amount: number): string {
  const parts = displayWithoutClaimblocks(existing)
  const label = `${amount} claimblocks`
  return parts ? `${parts} and ${label}` : label
}
