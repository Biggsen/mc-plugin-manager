import type { StructureFamiliesMap } from './shared/milestoneTiers'

/** Counters ExplorationCore treats as main discovery totals, not structure families. */
const MAIN_COUNTERS = new Set([
  'total_discovered',
  'regions_discovered',
  'villages_discovered',
  'hearts_discovered',
  'nerves_discovered',
  'souls_discovered',
  'nether_regions_discovered',
  'nether_hearts_discovered',
  'structures_found',
])

const TOKEN = /^[a-z0-9_]+$/

/**
 * ExplorationCore structure-counters.yml. One line per imported structure family.
 * The plugin rejects the whole file when a type or counter is not a lowercase token,
 * when a counter is repeated, or when a counter is a main discovery name.
 */
export function renderStructureCountersYaml(structureFamilies: StructureFamiliesMap | undefined): string {
  const families = structureFamilies ?? {}
  const seenCounters = new Map<string, string>()
  const lines = ['# Structure type, then the counter name used by milestones and placeholders.', 'structures:']

  for (const type of Object.keys(families).sort()) {
    const counter = families[type]?.counter?.trim() ?? ''
    if (!TOKEN.test(type)) {
      throw new Error(`Structure counters: structure type "${type}" is not a lowercase token`)
    }
    if (!TOKEN.test(counter)) {
      throw new Error(`Structure counters: counter for "${type}" is not a lowercase token`)
    }
    if (MAIN_COUNTERS.has(counter)) {
      throw new Error(
        `Structure counters: counter "${counter}" for "${type}" is a main discovery counter`
      )
    }
    const existing = seenCounters.get(counter)
    if (existing) {
      throw new Error(
        `Structure counters: counter "${counter}" is used by both "${existing}" and "${type}"`
      )
    }
    seenCounters.set(counter, type)
    lines.push(`  ${type}: ${counter}`)
  }

  if (seenCounters.size === 0) {
    return `${lines[0]}\nstructures: {}\n`
  }
  return `${lines.join('\n')}\n`
}
