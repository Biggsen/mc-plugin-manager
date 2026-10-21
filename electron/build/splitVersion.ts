/** Own serial wins; otherwise the old shared plugin number from before files were split. */
export function currentSplitVersion(own: number | undefined, shared: number | undefined): number {
  if (Number.isInteger(own) && (own as number) > 0) return own as number
  if (Number.isInteger(shared) && (shared as number) > 0) return shared as number
  return 0
}

export function nextSplitVersion(
  own: number | undefined,
  shared: number | undefined,
  reuseStoredVersion: boolean
): number {
  const current = currentSplitVersion(own, shared)
  if (reuseStoredVersion) return Math.max(1, current)
  return current + 1
}
