import type {
  OnboardingConfig,
  RegionRecord,
  RegionsMetaImportReport,
  RegionsMetaProfileChange,
  ServerProfile,
} from '../types'

type SpawnCenter = NonNullable<ServerProfile['spawnCenter']>
type LevelledMobs = NonNullable<NonNullable<ServerProfile['regionsMeta']>['levelledMobs']>
type StructureFamilies = NonNullable<NonNullable<ServerProfile['regionsMeta']>['structureFamilies']>

export interface RegionsMetaDiffInput {
  existingRegions: RegionRecord[]
  incomingRegions: RegionRecord[]
  existingSpawnCenter?: SpawnCenter
  incomingSpawnCenter?: SpawnCenter
  existingOnboarding?: OnboardingConfig
  incomingOnboarding?: OnboardingConfig
  existingLevelledMobs?: LevelledMobs
  incomingLevelledMobs?: LevelledMobs
  existingStructureFamilies?: StructureFamilies
  incomingStructureFamilies?: StructureFamilies
}

const REGION_FIELDS: Array<{ label: string; read: (region: RegionRecord) => unknown }> = [
  { label: 'kind', read: (region) => region.kind },
  { label: 'structure type', read: (region) => region.structureType ?? null },
  { label: 'discover method', read: (region) => region.discover.method },
  { label: 'recipe', read: (region) => region.discover.recipeId },
  { label: 'command id', read: (region) => region.discover.commandIdOverride ?? null },
  { label: 'display name', read: (region) => region.discover.displayNameOverride ?? null },
  { label: 'biomes', read: (region) => region.biomes ?? null },
  { label: 'category', read: (region) => region.category ?? null },
  { label: 'items', read: (region) => region.items ?? null },
  { label: 'theme', read: (region) => region.theme ?? null },
  { label: 'description', read: (region) => region.description ?? null },
  { label: 'coords', read: (region) => region.coords ?? null },
  { label: 'activation item', read: (region) => region.activationItem ?? null },
  { label: 'activation structure', read: (region) => region.activationStructure ?? null },
  { label: 'location clue', read: (region) => region.locationClue ?? null },
  { label: 'activation clue', read: (region) => region.activationClue ?? null },
]

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a == null || b == null) return a == null && b == null
  if (typeof a !== typeof b) return false
  if (typeof a !== 'object') return false
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    return a.every((item, index) => sameValue(item, b[index]))
  }
  const left = a as Record<string, unknown>
  const right = b as Record<string, unknown>
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const key of keys) {
    if (!sameValue(left[key], right[key])) return false
  }
  return true
}

function byId(regions: RegionRecord[]): Map<string, RegionRecord> {
  const map = new Map<string, RegionRecord>()
  for (const region of regions) map.set(region.id, region)
  return map
}

function changedFields(existing: RegionRecord, incoming: RegionRecord): string[] {
  return REGION_FIELDS.filter((field) => !sameValue(field.read(existing), field.read(incoming))).map(
    (field) => field.label
  )
}

function formatCoords(point: { world?: string; x: number; y?: number; z: number }): string {
  const nums = [String(point.x)]
  if (point.y !== undefined) nums.push(String(point.y))
  nums.push(String(point.z))
  return point.world ? `${point.world} ${nums.join(', ')}` : nums.join(', ')
}

function formatTeleport(teleport: OnboardingConfig['teleport']): string {
  let text = formatCoords(teleport)
  if (teleport.yaw !== undefined) text += ` yaw ${teleport.yaw}`
  if (teleport.pitch !== undefined) text += ` pitch ${teleport.pitch}`
  return text
}

function profileChanges(input: RegionsMetaDiffInput): RegionsMetaProfileChange[] {
  const changes: RegionsMetaProfileChange[] = []

  if (input.incomingSpawnCenter) {
    const next = input.incomingSpawnCenter
    const prev = input.existingSpawnCenter
    if (!prev || !sameValue(prev, next)) {
      changes.push({
        label: 'Spawn center',
        detail: prev ? `${formatCoords(prev)} → ${formatCoords(next)}` : `set to ${formatCoords(next)}`,
      })
    }
  }

  if (input.incomingOnboarding) {
    const next = input.incomingOnboarding
    const prev = input.existingOnboarding
    if (!prev || prev.startRegionId !== next.startRegionId) {
      changes.push({
        label: 'Start region',
        detail: prev?.startRegionId ? `${prev.startRegionId} → ${next.startRegionId}` : `set to ${next.startRegionId}`,
      })
    }
    if (!prev || !sameValue(prev.teleport, next.teleport)) {
      changes.push({
        label: 'Teleport',
        detail: prev ? `${formatTeleport(prev.teleport)} → ${formatTeleport(next.teleport)}` : `set to ${formatTeleport(next.teleport)}`,
      })
    }
  }

  const incomingMobs = input.incomingLevelledMobs
  if (incomingMobs?.villageBandStrategy !== undefined) {
    const prev = input.existingLevelledMobs?.villageBandStrategy
    const next = incomingMobs.villageBandStrategy
    if (prev !== next) {
      changes.push({
        label: 'Village band strategy',
        detail: prev ? `${prev} → ${next}` : `set to ${next}`,
      })
    }
  }

  if (incomingMobs?.regionBands) {
    const existingBands = input.existingLevelledMobs?.regionBands ?? {}
    for (const key of Object.keys(incomingMobs.regionBands).sort()) {
      const next = incomingMobs.regionBands[key]
      const prev = existingBands[key]
      if (prev === undefined) {
        changes.push({ label: `Region band ${key}`, detail: `added (${next})` })
      } else if (prev !== next) {
        changes.push({ label: `Region band ${key}`, detail: `${prev} → ${next}` })
      }
    }
  }

  if (input.incomingStructureFamilies) {
    const existingFamilies = input.existingStructureFamilies ?? {}
    for (const key of Object.keys(input.incomingStructureFamilies).sort()) {
      const next = input.incomingStructureFamilies[key]
      const prev = existingFamilies[key]
      if (!prev) {
        changes.push({ label: `Structure family ${key}`, detail: 'added' })
      } else if (
        prev.label !== next.label ||
        prev.counter !== next.counter ||
        prev.shortLabel !== next.shortLabel
      ) {
        const bits: string[] = []
        if (prev.label !== next.label) bits.push(`label ${prev.label} → ${next.label}`)
        if (prev.shortLabel !== next.shortLabel) {
          bits.push(`short label ${prev.shortLabel ?? '(none)'} → ${next.shortLabel ?? '(none)'}`)
        }
        if (prev.counter !== next.counter) bits.push(`counter ${prev.counter} → ${next.counter}`)
        changes.push({ label: `Structure family ${key}`, detail: bits.join(', ') })
      }
    }
  }

  return changes
}

export function buildRegionsMetaImportReport(input: RegionsMetaDiffInput): RegionsMetaImportReport {
  const existing = byId(input.existingRegions)
  const incoming = byId(input.incomingRegions)

  const added: string[] = []
  const removed: string[] = []
  const changed: RegionsMetaImportReport['changed'] = []
  const loreBookAnchorsKept: string[] = []
  const loreBookDescriptionsCleared: string[] = []
  let unchanged = 0

  for (const id of incoming.keys()) {
    if (!existing.has(id)) added.push(id)
  }
  for (const [id, region] of existing) {
    if (!incoming.has(id)) {
      removed.push(id)
      continue
    }
    const fields = changedFields(region, incoming.get(id)!)
    if (fields.length > 0) changed.push({ id, fields })
    else unchanged += 1
    if (region.loreBookAnchors && region.loreBookAnchors.length > 0) loreBookAnchorsKept.push(id)
    if (region.loreBookDescription) loreBookDescriptionsCleared.push(id)
  }

  added.sort()
  removed.sort()
  changed.sort((a, b) => a.id.localeCompare(b.id))
  loreBookAnchorsKept.sort()
  loreBookDescriptionsCleared.sort()

  return {
    added,
    removed,
    changed,
    unchanged,
    loreBookAnchorsKept,
    loreBookDescriptionsCleared,
    profile: profileChanges(input),
  }
}

export function summarizeRegionsMetaImport(report: RegionsMetaImportReport): string {
  const hadExisting = report.removed.length + report.changed.length + report.unchanged > 0
  const regionBits: string[] = []
  if (report.added.length) regionBits.push(`${report.added.length} added`)
  if (report.removed.length) regionBits.push(`${report.removed.length} removed`)
  if (report.changed.length) regionBits.push(`${report.changed.length} changed`)
  if (hadExisting && regionBits.length > 0) regionBits.push(`${report.unchanged} unchanged`)

  if (regionBits.length === 0) {
    return hadExisting ? 'No region changes.' : 'No regions in this file.'
  }
  if (!hadExisting) {
    const noun = report.added.length === 1 ? 'region' : 'regions'
    return `${report.added.length} ${noun} added.`
  }
  return `${regionBits.join(', ')}.`
}

export function regionsMetaReportHasDetails(report: RegionsMetaImportReport): boolean {
  return (
    report.added.length > 0 ||
    report.removed.length > 0 ||
    report.changed.length > 0 ||
    report.profile.length > 0 ||
    report.loreBookDescriptionsCleared.length > 0
  )
}
