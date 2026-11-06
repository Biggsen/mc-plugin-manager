/**
 * String formatters shared by the Electron main process and the renderer (generators + UI).
 */

/** Roman numerals I–X. Larger numbers stay decimal. */
export function toRomanLevel(n: number): string {
  const r = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
  if (n >= 1 && n <= 10) return r[n]
  return String(n)
}

/**
 * Split region-style ids on underscores and hyphens (e.g. inner-core, inner_core, inner-mid-core).
 */
export function splitRegionIdWords(id: string): string[] {
  return id.split(/[_-]+/).filter((w) => w.length > 0)
}

/**
 * Convert snake_case / hyphenated region ids to Title Case (with spaces).
 * Keeps "of" lowercase in the middle.
 * Examples: cherrybrook -> Cherrybrook, heart_of_monkvos -> Heart of Monkvos, east-wing -> East Wing
 */
export function snakeToTitleCase(str: string): string {
  if (!str) return ''
  const words = splitRegionIdWords(str)
  if (words.length === 0) return ''
  return words
    .map((word, index) => {
      if (index > 0 && word.toLowerCase() === 'of') {
        return 'of'
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    })
    .join(' ')
}

/**
 * Format region ID for display (same logic as snakeToTitleCase for region IDs).
 */
export function formatRegionTitle(id: string): string {
  return snakeToTitleCase(id)
}

/**
 * Format region for display: use displayNameOverride if set, otherwise formatRegionTitle(id).
 */
export function formatRegionLabel(region: { id: string; discover?: { displayNameOverride?: string } }): string {
  return region.discover?.displayNameOverride ?? formatRegionTitle(region.id)
}

/**
 * Label for `structureType` keys (e.g. ancient_city → Ancient City).
 */
export function formatStructureTypeLabel(structureType: string): string {
  if (structureType === 'unknown') return 'Unknown type'
  return structureType
    .split('_')
    .map((seg) => seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Sanitize server name for use in file paths and build output.
 * Lowercase, replace non-alphanumeric with hyphen.
 */
export function sanitizeServerName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '-')
}
