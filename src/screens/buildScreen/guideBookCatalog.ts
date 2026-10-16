/** Bundled BookGUI guides, in the same order as the /guides menu. */
export const GUIDE_BOOKS = [
  { filename: 'guide_intro.yml', label: 'Intro' },
  { filename: 'guide_discovery.yml', label: 'Discovery' },
  { filename: 'guide_lore.yml', label: 'Lore' },
  { filename: 'guide_regions.yml', label: 'Regions' },
  { filename: 'guide_structures.yml', label: 'Structures' },
  { filename: 'guide_death.yml', label: 'Death' },
  { filename: 'guide_maps.yml', label: 'Maps' },
  { filename: 'guide_crates.yml', label: 'Crates' },
  { filename: 'guide_protection.yml', label: 'Protection' },
] as const

export type GuideBookFilename = (typeof GUIDE_BOOKS)[number]['filename']

/** Own serial, otherwise the old shared plugin number from before files were split. */
export function artifactVersionLabel(own: number | undefined, shared: number | undefined): string {
  const version =
    Number.isInteger(own) && (own as number) > 0
      ? own
      : Number.isInteger(shared) && (shared as number) > 0
        ? shared
        : undefined
  return version ? `v${version}` : 'not generated yet'
}

/** Own serial, otherwise the old shared BookGUI number from before books were split. */
export function guideBookVersionLabel(own: number | undefined, shared: number | undefined): string {
  return artifactVersionLabel(own, shared)
}

export function initialGuideBookSelection(): Record<GuideBookFilename, boolean> {
  return GUIDE_BOOKS.reduce(
    (acc, book) => {
      acc[book.filename] = true
      return acc
    },
    {} as Record<GuideBookFilename, boolean>
  )
}
