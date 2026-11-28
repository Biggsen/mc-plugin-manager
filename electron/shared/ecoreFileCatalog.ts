/** ExplorationCore files that can be written on their own, in emit order. */
export const ECORE_FILES = [
  { id: 'config', label: 'Config' },
  { id: 'guides', label: 'Guides' },
  { id: 'totals', label: 'Totals' },
  { id: 'location-index', label: 'Location index' },
  { id: 'structure-counters', label: 'Structure counters' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'detection-sites', label: 'Detection sites' },
  { id: 'activation-sites', label: 'Activation sites' },
] as const

export type EcoreFileId = (typeof ECORE_FILES)[number]['id']

export const ECORE_FILE_IDS: readonly EcoreFileId[] = ECORE_FILES.map((file) => file.id)

/**
 * Files added after ExplorationCore was split into per-file serials.
 * They do not borrow `generatorVersions.explorationcore`.
 */
const OWN_SERIAL_ONLY: readonly EcoreFileId[] = ['activation-sites']

export function ecoreInheritsSharedSerial(id: EcoreFileId): boolean {
  return !OWN_SERIAL_ONLY.includes(id)
}
