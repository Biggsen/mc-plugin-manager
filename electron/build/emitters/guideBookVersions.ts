import { currentSplitVersion, nextSplitVersion } from '../splitVersion'

/** Display and emit serial for one guide book. Own serial wins; otherwise the old shared BookGUI number. */
export function currentGuideBookVersion(
  own: number | undefined,
  sharedBookgui: number | undefined
): number {
  return currentSplitVersion(own, sharedBookgui)
}

export function nextGuideBookVersion(
  own: number | undefined,
  sharedBookgui: number | undefined,
  reuseStoredVersion: boolean
): number {
  return nextSplitVersion(own, sharedBookgui, reuseStoredVersion)
}
