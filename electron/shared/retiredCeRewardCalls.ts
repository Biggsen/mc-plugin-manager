/** Enchantment-book and potion `ce call` lines left in older reward saves. */
export function isRetiredCeRewardCall(line: string): boolean {
  const match = String(line).trim().match(/^ce\s+call\s+(\S+)/i)
  if (!match) return false
  const token = match[1]
  return token.startsWith('get_book_') || token.startsWith('get_potion_')
}
