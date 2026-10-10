const LORE_GUIDE = 'guide_lore.yml'

/**
 * Which bundled guide yml files to write.
 * `requested` omitted means every available book. Lore is omitted when the profile has no lore text.
 */
export function guideBooksToWrite(
  available: string[],
  requested: string[] | undefined,
  hasLore: boolean
): string[] {
  const files = [...available].filter((filename) => filename.endsWith('.yml')).sort()
  const withoutLore = hasLore ? files : files.filter((filename) => filename !== LORE_GUIDE)
  if (!requested) return withoutLore
  const wanted = new Set(requested)
  return withoutLore.filter((filename) => wanted.has(filename))
}
