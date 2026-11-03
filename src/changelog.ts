export interface ChangelogEntry {
  date: string
  notes: string[]
}

/** Parse `## YYYY-MM-DD` sections and their `-` lines. Newest date first. */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = []
  let current: ChangelogEntry | null = null

  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^##\s+(\d{4}-\d{2}-\d{2})\s*$/.exec(line)
    if (heading) {
      current = { date: heading[1], notes: [] }
      entries.push(current)
      continue
    }
    const item = /^-\s+(.+)\s*$/.exec(line)
    if (item && current) current.notes.push(item[1])
  }

  return entries
    .filter((entry) => entry.notes.length > 0)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
}

export function formatChangelogDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
