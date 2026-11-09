/** Main `CrazyCrates/config.yml`, separate from each crate YAML. */
export const CRAZYCRATES_CONFIG_FILE_ID = 'config'

const CRATE_FILE_PREFIX = 'crate:'

/** Legacy fallback crates when a server has no library assignments. */
export const CRAZY_CRATES_LEGACY_FILES = [
  { outputStem: 'HeartCrate', label: 'Heart crate' },
  { outputStem: 'RegionCrate', label: 'Region crate' },
  { outputStem: 'VillageCrate', label: 'Village crate' },
] as const

export function crazyCratesCrateFileId(outputStem: string): string {
  return `${CRATE_FILE_PREFIX}${outputStem}`
}

export function crazyCratesOutputStemFromFileId(id: string): string | null {
  if (!id.startsWith(CRATE_FILE_PREFIX)) return null
  const stem = id.slice(CRATE_FILE_PREFIX.length)
  return stem.length > 0 ? stem : null
}

export interface CrazyCratesLibraryRef {
  id: string
  name: string
  outputStem: string
}

export interface CrazyCratesFileRow {
  id: string
  label: string
}

/**
 * Config, then one row per crate this server would emit.
 * Empty assignments use the three bundled stems. Missing, blank, and duplicate stems are skipped.
 */
export function listCrazyCratesFileRows(
  libraryCrateIds: readonly string[] | undefined,
  library: readonly CrazyCratesLibraryRef[]
): CrazyCratesFileRow[] {
  const rows: CrazyCratesFileRow[] = [{ id: CRAZYCRATES_CONFIG_FILE_ID, label: 'Config' }]
  const ids = libraryCrateIds ?? []
  if (ids.length === 0) {
    for (const crate of CRAZY_CRATES_LEGACY_FILES) {
      rows.push({ id: crazyCratesCrateFileId(crate.outputStem), label: crate.label })
    }
    return rows
  }

  const byId = new Map(library.map((entry) => [entry.id, entry]))
  const seenStems = new Set<string>()
  for (const rawId of ids) {
    const entry = byId.get(rawId)
    if (!entry) continue
    const outputStem = entry.outputStem.trim()
    if (!outputStem) continue
    const key = outputStem.toLowerCase()
    if (seenStems.has(key)) continue
    seenStems.add(key)
    const name = entry.name.trim()
    rows.push({
      id: crazyCratesCrateFileId(outputStem),
      label: name.length > 0 ? name : outputStem,
    })
  }
  return rows
}

export function crazyCratesFileLabel(id: string, rows?: readonly CrazyCratesFileRow[]): string {
  const known = rows?.find((row) => row.id === id)
  if (known) return known.label
  if (id === CRAZYCRATES_CONFIG_FILE_ID) return 'Config'
  const stem = crazyCratesOutputStemFromFileId(id)
  if (stem) {
    const legacy = CRAZY_CRATES_LEGACY_FILES.find((crate) => crate.outputStem === stem)
    return legacy?.label ?? stem
  }
  return id
}
