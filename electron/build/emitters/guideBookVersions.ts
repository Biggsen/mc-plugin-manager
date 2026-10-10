/** Display and emit serial for one guide book. Own serial wins; otherwise the old shared BookGUI number. */
export function currentGuideBookVersion(
  own: number | undefined,
  sharedBookgui: number | undefined
): number {
  if (Number.isInteger(own) && (own as number) > 0) return own as number
  if (Number.isInteger(sharedBookgui) && (sharedBookgui as number) > 0) return sharedBookgui as number
  return 0
}

export function nextGuideBookVersion(
  own: number | undefined,
  sharedBookgui: number | undefined,
  testBuild: boolean
): number {
  const current = currentGuideBookVersion(own, sharedBookgui)
  if (testBuild) return Math.max(1, current)
  return current + 1
}
